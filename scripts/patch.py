"""Manage the zero-token agy-vaporwave CSS theme patch in Antigravity app.asar."""
import argparse
import contextlib
import hashlib
import json
import os
import shutil
import struct
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent

PRELOAD_START = b"// AGY_VAPORWAVE_THEME_V1_START"
PRELOAD_END = b"// AGY_VAPORWAVE_THEME_V1_END"

AGY_MEME_PRELOAD_START = b"// HAKIMI_STICKERS_BEGIN_2"
AGY_MEME_PRELOAD_END = b"// HAKIMI_STICKERS_END_2"
AGY_REVEAL_PRELOAD_START = b"// AGY_REVEAL_EXPLORER_PRELOAD_V1_START"
AGY_REVEAL_PRELOAD_END = b"// AGY_REVEAL_EXPLORER_PRELOAD_V1_END"
NEKO_HUD_BEGIN = b"// ===== GEMINI_NEKO_HUD_BEGIN ====="
NEKO_HUD_END = b"// ===== GEMINI_NEKO_HUD_END ====="


def hash_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def load_hook_bytes() -> bytes:
    raw = (ROOT / "preload_theme.js").read_bytes()
    if raw.count(PRELOAD_START) != 1 or raw.count(PRELOAD_END) != 1:
        raise ValueError("preload_theme.js 标记异常")
    return raw.strip(b"\r\n")


def patch_content(old: bytes, block_bytes: bytes, installing: bool) -> bytes:
    has_start = PRELOAD_START in old
    has_end = PRELOAD_END in old
    if has_start or has_end:
        if old.count(PRELOAD_START) != 1 or old.count(PRELOAD_END) != 1:
            raise ValueError("检测到重复或不完整的 agy-vaporwave 补丁标记")
        start_idx = old.index(PRELOAD_START)
        end_idx = old.index(PRELOAD_END)
        if end_idx < start_idx:
            raise ValueError("检测到顺序异常的 agy-vaporwave 补丁标记")
        stop_idx = end_idx + len(PRELOAD_END)
        if not installing:
            if start_idx > 0 and old[start_idx - 1 : start_idx] == b"\n":
                start_idx -= 1
            elif stop_idx < len(old) and old[stop_idx : stop_idx + 1] == b"\n":
                stop_idx += 1
            return old[:start_idx] + old[stop_idx:]
        return old[:start_idx] + block_bytes + old[stop_idx:]

    if not installing:
        return old

    return (old + b"\n" + block_bytes) if old else block_bytes


def entries(files: dict):
    for entry in files.values():
        if "files" in entry:
            yield from entries(entry["files"])
        elif "offset" in entry:
            yield entry


def unpack(archive: bytes):
    if len(archive) < 16:
        raise ValueError("ASAR 文件过小")
    marker, header_size, padded, length = struct.unpack_from("<4I", archive)
    if marker != 4 or padded + 4 != header_size or not 16 + length <= 8 + header_size <= len(archive):
        raise ValueError("无法识别 ASAR 文件头")
    tree = json.loads(archive[16 : 16 + length])
    return tree, archive[8 + header_size :]


def change(archive: bytes, action: str) -> bytes:
    if action not in ("install", "uninstall"):
        raise ValueError(f"Unsupported action: {action}")
    installing = action == "install"

    tree, payload = unpack(archive)
    files = tree["files"]

    def content(entry: dict) -> bytes:
        offset = int(entry["offset"])
        return payload[offset : offset + entry["size"]]

    package = json.loads(content(files["package.json"]))
    if package.get("name") != "antigravity" or package.get("main") not in ("./dist/main.js", "dist/main.js"):
        raise ValueError("无法识别 Antigravity 主进程入口")

    pre_entry = files["dist"]["files"]["preload.js"]
    orig_pre = content(pre_entry)
    if installing and b"ipcRenderer" not in orig_pre:
        raise ValueError("找不到 Electron preload IPC 接口")

    pre_block = load_hook_bytes()
    new_pre = patch_content(orig_pre, pre_block, installing)
    if new_pre == orig_pre:
        return archive

    start = int(pre_entry["offset"])
    stop = start + pre_entry["size"]
    if not 0 <= start <= stop <= len(payload):
        raise ValueError("ASAR preload 入口区间无效")

    delta = len(new_pre) - (stop - start)
    new_payload = payload[:start] + new_pre + payload[stop:]

    for entry in entries(files):
        e_start = int(entry["offset"])
        e_stop = e_start + entry["size"]
        if not 0 <= e_start <= e_stop <= len(payload):
            raise ValueError("ASAR 文件越界")
        if e_start >= stop:
            entry["offset"] = str(e_start + delta)
        elif e_start < stop and e_stop > start and entry is not pre_entry:
            raise ValueError("preload.js 与其他文件共享区间")

    if "integrity" in pre_entry:
        info = pre_entry["integrity"]
        block_size = info["blockSize"]
        if info["algorithm"] != "SHA256" or block_size <= 0:
            raise ValueError("未知的 ASAR 完整性格式")
        info.update(
            hash=hash_bytes(new_pre),
            blocks=[hash_bytes(new_pre[i : i + block_size]) for i in range(0, len(new_pre), block_size)],
        )
    pre_entry["size"] = len(new_pre)

    header = json.dumps(tree, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    pad = (len(header) + 3) & ~3
    return struct.pack("<4I", 4, pad + 8, pad + 4, len(header)) + header + bytes(pad - len(header)) + new_payload


def verify_asar_integrity(archive: bytes) -> bytes:
    tree, payload = unpack(archive)
    for entry in entries(tree["files"]):
        start = int(entry["offset"])
        stop = start + entry["size"]
        if not 0 <= start <= stop <= len(payload):
            raise ValueError("ASAR 校验失败：存在越界偏移")
        data = payload[start:stop]
        if "integrity" in entry:
            info = entry["integrity"]
            block_size = info["blockSize"]
            if info["algorithm"] != "SHA256" or block_size <= 0:
                raise ValueError("ASAR 校验失败：不支持的完整性算法")
            if info["hash"] != hash_bytes(data):
                raise ValueError("ASAR 校验失败：文件整包 SHA256 不匹配")
            expected_blocks = [hash_bytes(data[i : i + block_size]) for i in range(0, len(data), block_size)]
            if info["blocks"] != expected_blocks:
                raise ValueError("ASAR 校验失败：分块 SHA256 不匹配")
    pre_entry = tree["files"]["dist"]["files"]["preload.js"]
    p_off, p_sz = int(pre_entry["offset"]), pre_entry["size"]
    return payload[p_off : p_off + p_sz]


def find_target(override=None) -> Path:
    requested = override or os.environ.get("AGY_APP_ASAR")
    if requested:
        path = Path(requested).expanduser()
        candidates = [path / "resources/app.asar", path / "app.asar"] if path.is_dir() else [path]
    elif sys.platform == "win32":
        candidates = [Path(os.environ["LOCALAPPDATA"]) / "Programs/antigravity/resources/app.asar"]
    else:
        candidates = []
        exe = shutil.which("antigravity")
        if exe:
            parent = Path(exe).resolve().parent
            candidates.extend([parent / "resources/app.asar", parent.parent / "resources/app.asar"])
        candidates.extend(
            Path(d) / "resources/app.asar"
            for d in ("/usr/share/antigravity", "/opt/antigravity", "/opt/Antigravity")
        )
    for candidate in candidates:
        if candidate.name == "app.asar" and candidate.is_file():
            return candidate.resolve()
    raise FileNotFoundError("未找到 app.asar，请用 --target 指定安装根目录或 app.asar 路径")


@contextlib.contextmanager
def install_lock(target: Path):
    if os.name == "posix":
        import fcntl
        directory = os.open(str(target.parent), os.O_RDONLY)
        try:
            fcntl.flock(directory, fcntl.LOCK_EX)
            yield
        finally:
            os.close(directory)
        return
    import msvcrt
    key = hashlib.sha256(str(target.resolve()).casefold().encode()).hexdigest()[:16]
    with (Path(tempfile.gettempdir()) / ("agy-vaporwave-" + key + ".lock")).open("a+b") as lock:
        lock.seek(0)
        msvcrt.locking(lock.fileno(), msvcrt.LK_LOCK, 1)
        try:
            yield
        finally:
            lock.seek(0)
            msvcrt.locking(lock.fileno(), msvcrt.LK_UNLCK, 1)


def extract_installed_block(pre_bytes: bytes):
    has_start = PRELOAD_START in pre_bytes
    has_end = PRELOAD_END in pre_bytes
    if not has_start and not has_end:
        return None
    if pre_bytes.count(PRELOAD_START) != 1 or pre_bytes.count(PRELOAD_END) != 1:
        return b""
    start_idx = pre_bytes.index(PRELOAD_START)
    end_idx = pre_bytes.index(PRELOAD_END)
    if end_idx < start_idx:
        return b""
    return pre_bytes[start_idx : end_idx + len(PRELOAD_END)]


def inspect_markers(pre_bytes: bytes) -> dict:
    return {
        "vaporwave": PRELOAD_START in pre_bytes and PRELOAD_END in pre_bytes,
        "agy_meme": AGY_MEME_PRELOAD_START in pre_bytes and AGY_MEME_PRELOAD_END in pre_bytes,
        "agy_reveal": AGY_REVEAL_PRELOAD_START in pre_bytes and AGY_REVEAL_PRELOAD_END in pre_bytes,
        "antigravity_observer": NEKO_HUD_BEGIN in pre_bytes and NEKO_HUD_END in pre_bytes,
    }


def cmd_status(override=None):
    target = find_target(override)
    raw = target.read_bytes()
    pre_bytes = verify_asar_integrity(raw)
    st = inspect_markers(pre_bytes)
    local_hash = hash_bytes(load_hook_bytes())[:12]
    installed_block = extract_installed_block(pre_bytes)
    if installed_block is None:
        sync_info = f"未安装（本地版本 {local_hash}）"
    elif not installed_block:
        sync_info = f"标记异常（建议运行 install 修复，本地版本 {local_hash}）"
    else:
        inst_hash = hash_bytes(installed_block)[:12]
        if inst_hash == local_hash:
            sync_info = f"最新一致 ({inst_hash})"
        else:
            sync_info = f"已过期（ASAR={inst_hash}, 本地={local_hash}，需退出 Antigravity 后运行 install 同步）"

    print(f"目标文件: {target}")
    print(f"agy-vaporwave 主题补丁:         {'已安装' if st['vaporwave'] else '未安装'}")
    print(f"agy-vaporwave 同步状态:         {sync_info}")
    print(f"agy-meme 预加载补丁:            {'已保留' if st['agy_meme'] else '未安装'}")
    print(f"agy-reveal 预加载补丁:          {'已保留' if st['agy_reveal'] else '未安装'}")
    print(f"antigravity-observer 预加载补丁: {'已保留' if st['antigravity_observer'] else '未安装'}")


def cmd_dry_run(override=None):
    target = find_target(override)
    original = target.read_bytes()
    orig_pre = verify_asar_integrity(original)
    before = inspect_markers(orig_pre)

    installed = change(original, "install")
    inst_pre = verify_asar_integrity(installed)
    inst = inspect_markers(inst_pre)

    if not inst["vaporwave"]:
        raise RuntimeError("dry-run 失败：安装后未检测到 agy-vaporwave 补丁标记")
    for key in ("agy_meme", "agy_reveal", "antigravity_observer"):
        if before[key] and not inst[key]:
            raise RuntimeError(f"dry-run 失败：共存补丁 {key} 标记丢失")

    reinstalled = change(installed, "install")
    if reinstalled != installed:
        raise RuntimeError("dry-run 失败：重复安装不满足幂等性")

    restored = change(installed, "uninstall")
    verify_asar_integrity(restored)
    if not before["vaporwave"] and restored != original:
        raise RuntimeError("dry-run 失败：卸载后未能与原始 app.asar 字节级一致还原")

    print(f"目标文件: {target}")
    print(f"原始大小: {len(original)} 字节 -> 模拟安装后: {len(installed)} 字节 -> 模拟卸载后: {len(restored)} 字节")
    print(
        "共存检查: "
        f"agy_meme={inst['agy_meme']}, "
        f"agy_reveal={inst['agy_reveal']}, "
        f"antigravity_observer={inst['antigravity_observer']}"
    )
    print("幂等安装校验: 通过")
    print("ASAR 全量 SHA256 完整性校验: 通过")
    print(f"卸载字节级还原校验: {'通过 (100% 一致)' if restored == original else '已移除补丁 (原本已含旧补丁)'}")


def cmd_apply(action: str, override=None):
    target = find_target(override)
    with install_lock(target):
        before = target.read_bytes()
        after = change(before, action)
        if before == after:
            print(f"已是目标状态（{action}），未修改 {target}。")
            return
        verify_asar_integrity(after)
        with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as f:
            temp = Path(f.name)
        try:
            temp.write_bytes(after)
            if temp.read_bytes() != after or change(after, action) != after or target.read_bytes() != before:
                raise ValueError("校验失败或客户端正在更新，请稍后重试")
            os.replace(temp, target)
        finally:
            temp.unlink(missing_ok=True)
        print(f"操作成功（{action}）：{target}")
        print("重新打开 Antigravity 即可生效。")


def main():
    try:
        parser = argparse.ArgumentParser(description="Manage agy-vaporwave CSS theme patch.")
        parser.add_argument("action", choices=("install", "uninstall", "status", "dry-run"))
        parser.add_argument("--target", help="Antigravity 安装目录或 app.asar 路径")
        args = parser.parse_args()
        if args.action == "status":
            cmd_status(args.target)
        elif args.action == "dry-run":
            cmd_dry_run(args.target)
        else:
            cmd_apply(args.action, args.target)
    except PermissionError as err:
        sys.exit(f"文件正被占用（请先完全退出 Antigravity 客户端后重试）：{err}")
    except (OSError, ValueError, RuntimeError, KeyError, struct.error) as err:
        sys.exit(f"执行失败：{err}")


if __name__ == "__main__":
    main()

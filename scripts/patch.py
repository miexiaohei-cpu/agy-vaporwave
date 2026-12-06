"""Manage the agy-vaporwave plugin bundle and Antigravity app.asar CSS/IPC bridge."""
import argparse
import contextlib
import hashlib
import json
import os
import re
import shutil
import struct
import sys
import tempfile
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPTS_DIR.parent

MAIN_START = b"// AGY_VAPORWAVE_MAIN_V1_START"
MAIN_END = b"// AGY_VAPORWAVE_MAIN_V1_END"
PRELOAD_START = b"// AGY_VAPORWAVE_THEME_V1_START"
PRELOAD_END = b"// AGY_VAPORWAVE_THEME_V1_END"

COEXIST_MAIN = {
    "agy_meme": b"AGY_MEME_COLLECTION_READER_V1",
    "agy_reveal": b"AGY_REVEAL_EXPLORER_MAIN_V1_START",
    "antigravity_observer": b"===== GEMINI_NEKO_HUD_BEGIN =====",
}
COEXIST_PRELOAD = {
    "agy_meme": b"HAKIMI_STICKERS_BEGIN_2",
    "agy_reveal": b"AGY_REVEAL_EXPLORER_PRELOAD_V1_START",
    "antigravity_observer": b"===== GEMINI_NEKO_HUD_BEGIN =====",
}


def hash_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def resolve_config_root() -> Path:
    env_dir = (os.environ.get("ANTIGRAVITY_CONFIG_DIR") or "").strip()
    if env_dir:
        return Path(env_dir).expanduser().resolve()
    return (Path.home() / ".gemini" / "config").resolve()


def resolve_plugin_paths() -> dict:
    cfg = resolve_config_root()
    return {
        "config_root": cfg,
        "plugin_dir": cfg / "plugins" / "agy-vaporwave",
        "data_dir": cfg / "agy-vaporwave",
    }


def resolve_node_executable() -> str:
    found = shutil.which("node")
    if found:
        return found.replace("\\", "/")
    return "node"


def load_hook_bytes(filename: str, start_marker: bytes, end_marker: bytes) -> bytes:
    raw = (SCRIPTS_DIR / filename).read_bytes()
    if raw.count(start_marker) != 1 or raw.count(end_marker) != 1:
        raise ValueError(f"{filename} 标记异常")
    return raw.strip(b"\r\n")


def patch_content(old: bytes, start_marker: bytes, end_marker: bytes, block_bytes: bytes, installing: bool) -> bytes:
    has_start = start_marker in old
    has_end = end_marker in old
    if has_start or has_end:
        if old.count(start_marker) != 1 or old.count(end_marker) != 1:
            raise ValueError("检测到重复或不完整的 agy-vaporwave 补丁标记")
        start_idx = old.index(start_marker)
        end_idx = old.index(end_marker)
        if end_idx < start_idx:
            raise ValueError("检测到顺序异常的 agy-vaporwave 补丁标记")
        stop_idx = end_idx + len(end_marker)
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


def extract_block(raw_bytes: bytes, start_marker: bytes, end_marker: bytes):
    has_start = start_marker in raw_bytes
    has_end = end_marker in raw_bytes
    if not has_start and not has_end:
        return None
    if raw_bytes.count(start_marker) != 1 or raw_bytes.count(end_marker) != 1:
        return b""
    start_idx = raw_bytes.index(start_marker)
    end_idx = raw_bytes.index(end_marker)
    if end_idx < start_idx:
        return b""
    return raw_bytes[start_idx : end_idx + len(end_marker)]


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

    dist = files["dist"]["files"]
    main_entry, pre_entry = dist["main.js"], dist["preload.js"]
    orig_main, orig_pre = content(main_entry), content(pre_entry)

    if installing and (
        b"ipcRenderer" not in orig_pre
        or not re.search(rb"""require\(\s*['"]electron['"]\s*\)""", orig_main)
    ):
        raise ValueError("找不到 Electron 主进程或 preload IPC 接口")

    main_block = load_hook_bytes("main_bridge.js", MAIN_START, MAIN_END)
    pre_block = load_hook_bytes("preload_theme.js", PRELOAD_START, PRELOAD_END)

    new_main = patch_content(orig_main, MAIN_START, MAIN_END, main_block, installing)
    new_pre = patch_content(orig_pre, PRELOAD_START, PRELOAD_END, pre_block, installing)

    edits = {id(main_entry): new_main, id(pre_entry): new_pre}
    if new_main == orig_main and new_pre == orig_pre:
        return archive

    changes = sorted(
        (int(e["offset"]), int(e["offset"]) + e["size"], id(e), edits[id(e)])
        for e in (main_entry, pre_entry)
        if edits[id(e)] != content(e)
    )

    new_payload = bytearray()
    cursor = 0
    for start, stop, _, replacement in changes:
        if not cursor <= start <= stop <= len(payload):
            raise ValueError("ASAR 入口区间无效")
        new_payload.extend(payload[cursor:start])
        new_payload.extend(replacement)
        cursor = stop
    new_payload.extend(payload[cursor:])

    for entry in entries(files):
        start = int(entry["offset"])
        stop = start + entry["size"]
        if not 0 <= start <= stop <= len(payload):
            raise ValueError("ASAR 文件越界")
        shift = 0
        for lo, hi, owner, replacement in changes:
            if start >= hi:
                shift += len(replacement) - (hi - lo)
            elif start < hi and stop > lo and id(entry) != owner:
                raise ValueError("桌面入口与其他文件共享区间")
        entry["offset"] = str(start + shift)
        if id(entry) in edits and edits[id(entry)] != payload[start:stop]:
            data = edits[id(entry)]
            if "integrity" in entry:
                info = entry["integrity"]
                block_size = info["blockSize"]
                if info["algorithm"] != "SHA256" or block_size <= 0:
                    raise ValueError("未知的 ASAR 完整性格式")
                info.update(
                    hash=hash_bytes(data),
                    blocks=[hash_bytes(data[i : i + block_size]) for i in range(0, len(data), block_size)],
                )
            entry["size"] = len(data)

    header = json.dumps(tree, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    pad = (len(header) + 3) & ~3
    return struct.pack("<4I", 4, pad + 8, pad + 4, len(header)) + header + bytes(pad - len(header)) + new_payload


def verify_asar_integrity(archive: bytes) -> tuple:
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
    dist = tree["files"]["dist"]["files"]
    m_entry, p_entry = dist["main.js"], dist["preload.js"]
    m_off, m_sz = int(m_entry["offset"]), m_entry["size"]
    p_off, p_sz = int(p_entry["offset"]), p_entry["size"]
    return payload[m_off : m_off + m_sz], payload[p_off : p_off + p_sz]


def find_target(override=None) -> Path:
    requested = override or os.environ.get("AGY_APP_ASAR")
    if requested:
        path = Path(requested).expanduser()
        candidates = [path / "resources/app.asar", path / "app.asar"] if path.is_dir() else [path]
    elif sys.platform == "win32":
        local_app = Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData/Local"))
        candidates = [
            local_app / "Programs/antigravity/resources/app.asar",
            local_app / "Programs/Antigravity/resources/app.asar",
        ]
    elif sys.platform == "darwin":
        candidates = [Path("/Applications/Antigravity.app/Contents/Resources/app.asar")]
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


def inspect_markers(main_bytes: bytes, pre_bytes: bytes) -> dict:
    out = {
        "vaporwave_main": MAIN_START in main_bytes and MAIN_END in main_bytes,
        "vaporwave_preload": PRELOAD_START in pre_bytes and PRELOAD_END in pre_bytes,
    }
    for key in COEXIST_MAIN:
        out[f"{key}_main"] = COEXIST_MAIN[key] in main_bytes
    for key in COEXIST_PRELOAD:
        out[f"{key}_preload"] = COEXIST_PRELOAD[key] in pre_bytes
    return out


def describe_sync(raw_bytes: bytes, start_marker: bytes, end_marker: bytes, filename: str) -> str:
    local_hash = hash_bytes(load_hook_bytes(filename, start_marker, end_marker))[:12]
    installed_block = extract_block(raw_bytes, start_marker, end_marker)
    if installed_block is None:
        return f"未安装（本地版本 {local_hash}）"
    if not installed_block:
        return f"标记异常（建议运行 install 修复，本地版本 {local_hash}）"
    inst_hash = hash_bytes(installed_block)[:12]
    if inst_hash == local_hash:
        return f"最新一致 ({inst_hash})"
    return f"已过期（ASAR={inst_hash}, 本地={local_hash}，需退出 Antigravity 后运行 install 同步）"


def install_plugin_bundle() -> dict:
    paths = resolve_plugin_paths()
    plugin_dir = paths["plugin_dir"]
    data_dir = paths["data_dir"]
    assets_dir = plugin_dir / "assets"
    sidecar_dir = plugin_dir / "sidecars" / "theme-studio"

    assets_dir.mkdir(parents=True, exist_ok=True)
    sidecar_dir.mkdir(parents=True, exist_ok=True)
    data_dir.mkdir(parents=True, exist_ok=True)

    for rel in ("plugin.json", "README.md", "LICENSE"):
        src = REPO_ROOT / rel
        if src.is_file():
            shutil.copy2(src, plugin_dir / rel)

    logo_src = REPO_ROOT / "assets" / "logo.svg"
    if logo_src.is_file():
        shutil.copy2(logo_src, assets_dir / "logo.svg")

    for name in ("server.cjs", "ui.html"):
        shutil.copy2(REPO_ROOT / "sidecars" / "theme-studio" / name, sidecar_dir / name)

    sidecar_cfg = json.loads((REPO_ROOT / "sidecars" / "theme-studio" / "sidecar.json").read_text("utf-8"))
    sidecar_cfg["command"] = resolve_node_executable()
    (sidecar_dir / "sidecar.json").write_text(
        json.dumps(sidecar_cfg, ensure_ascii=False, indent=2) + "\n",
        "utf-8",
    )
    return paths


def uninstall_plugin_bundle(purge_data: bool = False) -> dict:
    paths = resolve_plugin_paths()
    if paths["plugin_dir"].exists():
        shutil.rmtree(paths["plugin_dir"])
    if purge_data and paths["data_dir"].exists():
        shutil.rmtree(paths["data_dir"])
    return paths


def cmd_status(override=None):
    paths = resolve_plugin_paths()
    plugin_ok = (paths["plugin_dir"] / "plugin.json").is_file() and (
        paths["plugin_dir"] / "sidecars" / "theme-studio" / "sidecar.json"
    ).is_file()
    print(f"插件目录: {paths['plugin_dir']} ({'已部署' if plugin_ok else '未部署'})")
    print(
        f"配置目录: {paths['data_dir']} "
        f"(prefs.json={'有' if (paths['data_dir'] / 'prefs.json').is_file() else '未生成'}, "
        f"custom.css={'有' if (paths['data_dir'] / 'custom.css').is_file() else '未生成'})"
    )

    target = find_target(override)
    raw = target.read_bytes()
    main_bytes, pre_bytes = verify_asar_integrity(raw)
    st = inspect_markers(main_bytes, pre_bytes)
    print(f"目标文件: {target}")
    print(f"main.js 桥接同步状态:            {describe_sync(main_bytes, MAIN_START, MAIN_END, 'main_bridge.js')}")
    print(f"preload.js 主题同步状态:         {describe_sync(pre_bytes, PRELOAD_START, PRELOAD_END, 'preload_theme.js')}")
    print(
        "共存检查 (main / preload):       "
        f"agy_meme={st['agy_meme_main']}/{st['agy_meme_preload']}, "
        f"agy_reveal={st['agy_reveal_main']}/{st['agy_reveal_preload']}, "
        f"antigravity_observer={st['antigravity_observer_main']}/{st['antigravity_observer_preload']}"
    )


def cmd_dry_run(override=None):
    target = find_target(override)
    original = target.read_bytes()
    orig_main, orig_pre = verify_asar_integrity(original)
    before = inspect_markers(orig_main, orig_pre)

    installed = change(original, "install")
    inst_main, inst_pre = verify_asar_integrity(installed)
    inst = inspect_markers(inst_main, inst_pre)

    if not (inst["vaporwave_main"] and inst["vaporwave_preload"]):
        raise RuntimeError("dry-run 失败：安装后未检测到完整的 agy-vaporwave 双端标记")
    for key in COEXIST_MAIN:
        if before[f"{key}_main"] and not inst[f"{key}_main"]:
            raise RuntimeError(f"dry-run 失败：main.js 共存补丁 {key} 标记丢失")
    for key in COEXIST_PRELOAD:
        if before[f"{key}_preload"] and not inst[f"{key}_preload"]:
            raise RuntimeError(f"dry-run 失败：preload.js 共存补丁 {key} 标记丢失")

    reinstalled = change(installed, "install")
    if reinstalled != installed:
        raise RuntimeError("dry-run 失败：重复安装不满足幂等性")

    restored = change(installed, "uninstall")
    verify_asar_integrity(restored)
    if not before["vaporwave_main"] and not before["vaporwave_preload"] and restored != original:
        raise RuntimeError("dry-run 失败：卸载后未能与原始 app.asar 字节级一致还原")

    print(f"目标文件: {target}")
    print(f"原始大小: {len(original)} 字节 -> 模拟安装后: {len(installed)} 字节 -> 模拟卸载后: {len(restored)} 字节")
    print(
        "共存检查 (main / preload): "
        f"agy_meme={inst['agy_meme_main']}/{inst['agy_meme_preload']}, "
        f"agy_reveal={inst['agy_reveal_main']}/{inst['agy_reveal_preload']}, "
        f"antigravity_observer={inst['antigravity_observer_main']}/{inst['antigravity_observer_preload']}"
    )
    print("幂等安装校验: 通过")
    print("ASAR 全量 SHA256 完整性校验: 通过")
    print(f"卸载还原校验: {'通过 (100% 字节一致)' if restored == original else '已移除补丁 (原本已含旧版本补丁)'}")


def cmd_apply(action: str, override=None, plugin_only: bool = False, purge_data: bool = False):
    if action == "install":
        paths = install_plugin_bundle()
        print(f"已部署标准插件目录: {paths['plugin_dir']}")
        if plugin_only:
            print("已完成 --plugin-only 部署；主题工坊可在侧栏刷新查看。")
            return
    else:
        paths = uninstall_plugin_bundle(purge_data=purge_data)
        print(f"已移除插件目录: {paths['plugin_dir']}" + ("（并清理用户配置）" if purge_data else "（已保留用户配置与 custom.css）"))
        if plugin_only:
            return

    target = find_target(override)
    with install_lock(target):
        before = target.read_bytes()
        after = change(before, action)
        if before == after:
            print(f"app.asar 已是目标状态（{action}），未重复写入 {target}。")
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
        parser = argparse.ArgumentParser(description="Manage agy-vaporwave plugin & Antigravity app.asar patch.")
        parser.add_argument("action", choices=("install", "uninstall", "status", "dry-run"))
        parser.add_argument("--target", help="Antigravity 安装目录或 app.asar 路径")
        parser.add_argument("--plugin-only", action="store_true", help="仅部署/卸载插件目录，不修改 app.asar")
        parser.add_argument("--purge-data", action="store_true", help="卸载时同时删除个人 prefs.json 与 custom.css")
        args = parser.parse_args()
        if args.action == "status":
            cmd_status(args.target)
        elif args.action == "dry-run":
            cmd_dry_run(args.target)
        else:
            cmd_apply(args.action, args.target, plugin_only=args.plugin_only, purge_data=args.purge_data)
    except PermissionError as err:
        sys.exit(f"文件正被占用（请先完全退出 Antigravity 客户端后重试）：{err}")
    except (OSError, ValueError, RuntimeError, KeyError, struct.error) as err:
        sys.exit(f"执行失败：{err}")


if __name__ == "__main__":
    main()

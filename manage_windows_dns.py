#!/usr/bin/env python3
"""
manage_windows_dns.py - Configure Cloudflare Family DNS (1.1.1.3) on Windows adapters.
Protects all browsers & apps on Windows (including Antigravity WebView) from adult & malware domains.
Usage (Run Terminal as Administrator for --enable / --restore):
  python manage_windows_dns.py --enable
  python manage_windows_dns.py --restore
  python manage_windows_dns.py --status
"""

import argparse
import ctypes
import json
import subprocess
import sys

sys.dont_write_bytecode = True

CLOUDFLARE_FAMILY_DNS = (
    "1.1.1.3",
    "1.0.0.3",
    "2606:4700:4700::1113",
    "2606:4700:4700::1003",
)

EXCLUDED_KEYWORDS = (
    "loopback",
    "vethernet",
    "wsl",
    "hyper-v",
    "tailscale",
    "wireguard",
    "zerotier",
    "tap-windows",
    "vmware",
    "virtualbox",
)


def setup_console_encoding():
    if sys.platform == "win32":
        for stream in (sys.stdout, sys.stderr):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def is_admin() -> bool:
    if sys.platform != "win32":
        return False
    try:
        return bool(ctypes.windll.shell32.IsUserAnAdmin())
    except Exception:
        return False


def run_ps(cmd: str):
    proc = subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", cmd],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    return proc.returncode, proc.stdout.strip(), proc.stderr.strip()


def get_target_adapters():
    ps_cmd = (
        "$items = @(Get-NetAdapter | Where-Object { $_.Status -eq 'Up' } | "
        "Select-Object Name, InterfaceDescription, InterfaceIndex); "
        "$items | ConvertTo-Json -Compress"
    )
    code, out, err = run_ps(ps_cmd)
    if code != 0:
        raise RuntimeError(err or "Không thể lấy danh sách card mạng từ Windows.")
    if not out:
        return []

    parsed = json.loads(out)
    adapters = parsed if isinstance(parsed, list) else [parsed]

    filtered = []
    for ad in adapters:
        name = (ad.get("Name") or "").lower()
        desc = (ad.get("InterfaceDescription") or "").lower()
        if any(kw in name or kw in desc for kw in EXCLUDED_KEYWORDS):
            continue
        filtered.append(ad)
    return filtered


def get_adapter_dns(if_index: int):
    ps_cmd = (
        f"$addrs = @(Get-DnsClientServerAddress -InterfaceIndex {if_index} | "
        "Select-Object AddressFamily, ServerAddresses); "
        "$addrs | ConvertTo-Json -Compress"
    )
    code, out, _ = run_ps(ps_cmd)
    if code != 0 or not out:
        return [], []

    parsed = json.loads(out)
    entries = parsed if isinstance(parsed, list) else [parsed]
    ipv4, ipv6 = [], []
    for entry in entries:
        fam = entry.get("AddressFamily")
        servers = entry.get("ServerAddresses") or []
        if isinstance(servers, str):
            servers = [servers]
        if fam == 2:
            ipv4.extend(servers)
        elif fam == 23:
            ipv6.extend(servers)
    return ipv4, ipv6


def show_status():
    print("=" * 64)
    print("  Trạng thái DNS các card mạng Windows (PureWeb Family DNS)")
    print("=" * 64)
    adapters = get_target_adapters()
    if not adapters:
        print("[!] Không tìm thấy card mạng vật lý nào đang hoạt động (Status = Up).")
        return 0

    for ad in adapters:
        idx = ad["InterfaceIndex"]
        ipv4, ipv6 = get_adapter_dns(idx)
        v4_str = ", ".join(ipv4) if ipv4 else "Tự động (DHCP)"
        v6_str = ", ".join(ipv6) if ipv6 else "Tự động (DHCP)"
        protected = "1.1.1.3" in ipv4
        badge = "🛡️ ĐANG BẬT Cloudflare Family (1.1.1.3)" if protected else "🌐 Mặc định / Khác"
        print(f"\n• Card: {ad['Name']} (Index: {idx})")
        print(f"  Mô tả      : {ad['InterfaceDescription']}")
        print(f"  Trạng thái : {badge}")
        print(f"  IPv4 DNS   : {v4_str}")
        print(f"  IPv6 DNS   : {v6_str}")
    return 0


def require_admin_or_exit():
    if not is_admin():
        print("[!] LỖI: Cần chạy Terminal / PowerShell bằng quyền Administrator (Run as Administrator).")
        print("    Chuột phải vào PowerShell/Terminal -> Run as administrator, rồi chạy lại lệnh.")
        sys.exit(1)


def clear_dns_cache():
    code, _, err = run_ps("Clear-DnsClientCache")
    if code == 0:
        print("[✓] Đã xóa bộ nhớ đệm DNS Windows (Clear-DnsClientCache).")
    else:
        print(f"[!] Cảnh báo: Không xóa được DNS cache: {err}")


def enable_dns():
    require_admin_or_exit()
    adapters = get_target_adapters()
    if not adapters:
        print("[!] Không tìm thấy card mạng nào đang hoạt động để cấu hình.")
        return 1

    dns_list_ps = ",".join(f"'{d}'" for d in CLOUDFLARE_FAMILY_DNS)
    print("[*] Đang áp dụng Cloudflare Family DNS (1.1.1.3 / 1.0.0.3)...")
    for ad in adapters:
        idx = ad["InterfaceIndex"]
        cmd = f"Set-DnsClientServerAddress -InterfaceIndex {idx} -ServerAddresses @({dns_list_ps})"
        code, _, err = run_ps(cmd)
        if code != 0:
            print(f"[!] Lỗi trên card '{ad['Name']}' (Index {idx}): {err}")
            return 1
        print(f"[✓] Đã bật Cloudflare Family DNS cho card: {ad['Name']} (Index {idx})")

    clear_dns_cache()
    print("\n[★] Hoàn tất! Mọi trình duyệt và WebView (bao gồm Antigravity) đều đã được lọc web người lớn.")
    return 0


def restore_dns():
    require_admin_or_exit()
    adapters = get_target_adapters()
    if not adapters:
        print("[!] Không tìm thấy card mạng nào đang hoạt động để khôi phục.")
        return 1

    print("[*] Đang khôi phục DNS về chế độ tự động (DHCP)...")
    for ad in adapters:
        idx = ad["InterfaceIndex"]
        cmd = f"Set-DnsClientServerAddress -InterfaceIndex {idx} -ResetServerAddresses"
        code, _, err = run_ps(cmd)
        if code != 0:
            print(f"[!] Lỗi trên card '{ad['Name']}' (Index {idx}): {err}")
            return 1
        print(f"[✓] Đã khôi phục DNS tự động (DHCP) cho card: {ad['Name']} (Index {idx})")

    clear_dns_cache()
    print("\n[★] Đã khôi phục DNS mặc định của Windows thành công.")
    return 0


def interactive_menu() -> int:
    while True:
        print("\n" + "=" * 56)
        print("  QUẢN LÝ CLOUDFLARE FAMILY DNS (1.1.1.3) CHO WINDOWS")
        print("=" * 56)
        print("  1. Bật bảo vệ Cloudflare Family DNS (1.1.1.3 / 1.0.0.3)")
        print("  2. Khôi phục DNS tự động mặc định (DHCP)")
        print("  3. Xem trạng thái DNS hiện tại")
        print("  0. Thoát")
        choice = input("\nChọn chức năng [0-3]: ").strip()
        if choice == "1":
            return enable_dns()
        if choice == "2":
            return restore_dns()
        if choice == "3":
            show_status()
        elif choice == "0":
            return 0
        else:
            print("[!] Lựa chọn không hợp lệ, vui lòng nhập 0, 1, 2 hoặc 3.")


def main() -> int:
    setup_console_encoding()
    parser = argparse.ArgumentParser(
        description="Quản lý Cloudflare Family DNS (1.1.1.3) cho toàn bộ card mạng Windows."
    )
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--enable", action="store_true", help="Bật Cloudflare Family DNS (1.1.1.3 / 1.0.0.3)")
    group.add_argument("--restore", action="store_true", help="Khôi phục DNS tự động mặc định (DHCP)")
    group.add_argument("--status", action="store_true", help="Kiểm tra trạng thái DNS hiện tại")
    args = parser.parse_args()

    try:
        if args.enable:
            return enable_dns()
        if args.restore:
            return restore_dns()
        if args.status:
            return show_status()
        return interactive_menu()
    except Exception as exc:
        print(f"[!] Lỗi thực thi: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())

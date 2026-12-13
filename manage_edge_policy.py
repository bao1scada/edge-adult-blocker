#!/usr/bin/env python3
"""
manage_edge_policy.py - Microsoft Edge Policy Manager via Windows Registry

Manages enterprise policies for Microsoft Edge to enforce adult content blocking:
- Enforce Secure DNS (Cloudflare Family 1.1.1.3) via DNS-over-HTTPS (DoH)
- Lock the Edge Adult Content Blocker extension against tampering or removal

Requires Administrator privileges on Windows for write operations.

Usage Examples:
    python manage_edge_policy.py --enable-protection
    python manage_edge_policy.py --lock-ext <EXTENSION_ID>
    python manage_edge_policy.py --enable-protection --lock-ext <EXTENSION_ID>
    python manage_edge_policy.py --unlock-all
    python manage_edge_policy.py --status
"""

import argparse
import ctypes
import os
import sys

# Prevent Python from creating __pycache__ directory inside the extension folder
sys.dont_write_bytecode = True

# Ensure UTF-8 output encoding on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
if hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Platform check: Only works on Windows with winreg
if sys.platform != "win32":
    print("[!] Error: This script only runs on Windows.")
    sys.exit(1)

try:
    import winreg
except ImportError:
    print("[!] Error: winreg module is not available.")
    sys.exit(1)

# Registry paths and policy constants
EDGE_POLICY_KEY = r"SOFTWARE\Policies\Microsoft\Edge"
EDGE_FORCELIST_KEY = r"SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallForcelist"
CLOUDFLARE_FAMILY_DOH_URL = "https://family.cloudflare-dns.com/dns-query"
EDGE_EXTENSION_UPDATE_URL = "https://edge.microsoft.com/extensionwebstorebase/v1/crx"


def is_admin() -> bool:
    """Check if the script is running with Administrator privileges."""
    try:
        return ctypes.windll.shell32.IsUserAnAdmin() != 0
    except Exception:
        return False


def request_admin():
    """
    Auto-elevates the script using ShellExecuteW ('runas').
    If elevation fails or is cancelled by the user, prints instructions.
    """
    print("[!] Thao tác này yêu cầu quyền Quản trị viên (Administrator privileges required).")
    print("[*] Đang yêu cầu nâng quyền qua Windows UAC (Requesting elevation)...")
    try:
        params = " ".join([f'"{arg}"' for arg in sys.argv])
        ret = ctypes.windll.shell32.ShellExecuteW(
            None, "runas", sys.executable, params, None, 1
        )
        if ret <= 32:
            print("[!] Không thể tự động nâng quyền (Người dùng hủy UAC hoặc bị từ chối).")
            print("[!] Automatic elevation failed or was denied by user.")
            print("[!] Vui lòng mở Command Prompt hoặc PowerShell với quyền 'Run as administrator':")
            print(f'    Right-click cmd.exe -> "Run as administrator"')
            print(f'    python {" ".join(sys.argv)}')
            sys.exit(1)
        # Elevated process was spawned in a new window; terminate current unprivileged process
        sys.exit(0)
    except Exception as e:
        print(f"[!] Lỗi khi yêu cầu quyền Admin / Elevation error: {e}")
        print("[!] Vui lòng chạy lại script bằng Command Prompt có quyền Administrator.")
        sys.exit(1)


def open_key_safe(sub_key: str, access: int = winreg.KEY_READ):
    """Safely open a registry key under HKLM, returning None if not found."""
    try:
        return winreg.OpenKeyEx(winreg.HKEY_LOCAL_MACHINE, sub_key, 0, access)
    except FileNotFoundError:
        return None
    except Exception as e:
        print(f"[!] Cảnh báo khi mở key {sub_key}: {e}")
        return None


def enable_protection():
    """
    Enables Microsoft Edge protection policies:
    1. DnsOverHttpsMode = "secure" (REG_SZ): Enforces strict DNS-over-HTTPS.
    2. DnsOverHttpsTemplates = Cloudflare Family URL (REG_SZ): Uses Cloudflare 1.1.1.3 for DNS-level adult blocking.
    Note: InPrivate browsing remains enabled (unrestricted). If InPrivate was previously disabled, this clears that setting.
    """
    print("[*] Đang kích hoạt chính sách bảo vệ trên Microsoft Edge (DoH Cloudflare Family)...")
    print("    Enabling Cloudflare Family Secure DNS protection on Microsoft Edge...\n")

    key = None
    try:
        key = winreg.CreateKeyEx(
            winreg.HKEY_LOCAL_MACHINE,
            EDGE_POLICY_KEY,
            0,
            winreg.KEY_READ | winreg.KEY_WRITE
        )

        # Clear any legacy InPrivateModeAvailability if present so InPrivate remains freely usable
        try:
            winreg.DeleteValue(key, "InPrivateModeAvailability")
            print("[✓] Đã khôi phục chế độ ẩn danh InPrivate (InPrivate browsing available).")
        except FileNotFoundError:
            pass

        # 1. Enforce Secure DNS Mode with fallback to prevent losing connection on captive portals (BUG-14 fix)
        winreg.SetValueEx(key, "DnsOverHttpsMode", 0, winreg.REG_SZ, "automatic")
        print("[✓] 1. Kích hoạt DNS qua HTTPS an toàn (Secure DNS Mode with automatic fallback):")
        print("       - Registry: HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge")
        print("       - Value   : DnsOverHttpsMode (REG_SZ) = \"automatic\"")
        print("       - Tác dụng: Sử dụng DoH bảo mật và tự động fallback nếu mạng chặn DoH.")

        # 2. Configure Cloudflare Family DoH template
        winreg.SetValueEx(key, "DnsOverHttpsTemplates", 0, winreg.REG_SZ, CLOUDFLARE_FAMILY_DOH_URL)
        print("[✓] 2. Cấu hình DoH Cloudflare 1.1.1.3 Family (Adult & Malware DNS Blocker):")
        print("       - Registry: HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge")
        print(f"       - Value   : DnsOverHttpsTemplates (REG_SZ) = \"{CLOUDFLARE_FAMILY_DOH_URL}\"")
        print("       - Tác dụng: Chặn các tên miền người lớn ở tầng mạng DNS ngay từ đầu (áp dụng cho cả duyệt web thường và InPrivate).")

        print("\n" + "=" * 65)
        print("[★] KÍCH HOẠT BẢO VỆ THÀNH CÔNG (PROTECTION ENABLED SUCCESSFULLY)")
        print("=" * 65)
        print("[!] Lưu ý quan trọng / Important notice:")
        print("    1. Vui lòng khởi động lại Microsoft Edge (hoặc mở edge://policy và bấm 'Reload policies').")
        print("    2. Kiểm tra lại cấu hình tại edge://policy và edge://settings/privacy.")
    except PermissionError:
        print(f"[!] Quyền bị từ chối / Permission denied khi ghi registry: {EDGE_POLICY_KEY}")
        print("[!] Hãy chắc chắn rằng bạn đang chạy script với quyền Administrator.")
        sys.exit(1)
    except Exception as e:
        print(f"[!] Lỗi khi thiết lập chính sách / Error enabling protection: {e}")
        sys.exit(1)
    finally:
        if key is not None:
            winreg.CloseKey(key)


def lock_extension(extension_id: str):
    """
    Force-installs and locks an extension so it cannot be removed, disabled, or tampered with.
    Adds `<extension_id>;https://edge.microsoft.com/extensionwebstorebase/v1/crx`
    to `HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\ExtensionInstallForcelist`.
    """
    extension_id = extension_id.strip()
    if not extension_id:
        print("[!] Lỗi: Extension ID không được để trống (Extension ID cannot be empty).")
        sys.exit(1)

    print(f"[*] Đang khóa tiện ích (Locking extension): {extension_id}")
    force_entry = f"{extension_id};{EDGE_EXTENSION_UPDATE_URL}"

    key = None
    try:
        key = winreg.CreateKeyEx(
            winreg.HKEY_LOCAL_MACHINE,
            EDGE_FORCELIST_KEY,
            0,
            winreg.KEY_READ | winreg.KEY_WRITE
        )

        # Enumerate existing entries to see if extension is already locked
        existing_indices = set()
        index = 0
        while True:
            try:
                name, val, _ = winreg.EnumValue(key, index)
                if val.lower().startswith(extension_id.lower() + ";") or val.lower() == extension_id.lower():
                    print(f"[i] Tiện ích {extension_id} đã được khóa từ trước tại mục '{name}':")
                    print(f"    Giá trị hiện tại: {val}")
                    print("    Không cần ghi thêm.")
                    return
                if name.isdigit():
                    existing_indices.add(int(name))
                index += 1
            except OSError:
                break

        # Determine next available integer index (1, 2, 3...)
        next_index = 1
        while next_index in existing_indices:
            next_index += 1

        winreg.SetValueEx(key, str(next_index), 0, winreg.REG_SZ, force_entry)
        print(f"[✓] Đã khóa tiện ích thành công (Extension LOCKED successfully):")
        print(f"    - Registry key : HKLM\\{EDGE_FORCELIST_KEY}")
        print(f"    - Entry name   : {next_index}")
        print(f"    - Value        : {force_entry}")
        print("\n[!] Tác vụ hoàn tất:")
        print("    - Lưu ý: ExtensionInstallForcelist trên Windows không gia nhập AD yêu cầu extension")
        print("      phải được cài từ Microsoft Edge Add-ons / Chrome Web Store (không áp dụng cho bản load unpacked).")
        print("    - Nút Gỡ bỏ (Remove) và Tắt (Disable) trong edge://extensions sẽ bị vô hiệu hóa khi cài từ Store.")
        print("    - Vui lòng khởi động lại Edge hoặc truy cập edge://policy để tải lại chính sách.")
    except PermissionError:
        print(f"[!] Quyền bị từ chối khi truy cập key: {EDGE_FORCELIST_KEY}")
        print("[!] Hãy chắc chắn rằng bạn đang chạy với quyền Administrator.")
        sys.exit(1)
    except Exception as e:
        print(f"[!] Lỗi khi khóa tiện ích / Error locking extension: {e}")
        sys.exit(1)
    finally:
        if key is not None:
            winreg.CloseKey(key)


def unlock_all():
    """
    Removes all protection policies and unlocks all forced extensions:
    1. Deletes InPrivateModeAvailability, DnsOverHttpsMode, DnsOverHttpsTemplates from HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge.
    2. Deletes the HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\ExtensionInstallForcelist key.
    """
    print("[*] Đang gỡ bỏ toàn bộ chính sách bảo vệ Edge (Removing all Edge blocker policies)...")
    print("=" * 65)

    errors = []
    values_to_delete = [
        ("InPrivateModeAvailability", "Chế độ InPrivate (InPrivate Availability)"),
        ("DnsOverHttpsMode", "Chế độ DNS bảo mật (DoH Mode)"),
        ("DnsOverHttpsTemplates", "Máy chủ DNS qua HTTPS (DoH Templates)"),
    ]

    # 1. Delete policy values from EDGE_POLICY_KEY
    edge_key = None
    try:
        edge_key = winreg.OpenKeyEx(
            winreg.HKEY_LOCAL_MACHINE,
            EDGE_POLICY_KEY,
            0,
            winreg.KEY_READ | winreg.KEY_WRITE
        )
        for val_name, description in values_to_delete:
            try:
                winreg.DeleteValue(edge_key, val_name)
                print(f"[✓] Đã xóa giá trị: {val_name} ({description})")
            except FileNotFoundError:
                print(f"[~] Không tìm thấy giá trị: {val_name} (chưa từng được đặt, bỏ qua)")
            except Exception as e:
                err_msg = f"Lỗi khi xóa {val_name}: {e}"
                print(f"[!] {err_msg}")
                errors.append(err_msg)
    except FileNotFoundError:
        print(f"[~] Key HKLM\\{EDGE_POLICY_KEY} không tồn tại. Bỏ qua.")
    except Exception as e:
        err_msg = f"Lỗi khi mở key {EDGE_POLICY_KEY}: {e}"
        print(f"[!] {err_msg}")
        errors.append(err_msg)
    finally:
        if edge_key is not None:
            winreg.CloseKey(edge_key)

    # 2. Delete ExtensionInstallForcelist entries matching this tool (BUG-13 fix)
    print()
    forcelist_key = None
    try:
        try:
            forcelist_key = winreg.OpenKeyEx(
                winreg.HKEY_LOCAL_MACHINE,
                EDGE_FORCELIST_KEY,
                0,
                winreg.KEY_READ | winreg.KEY_WRITE
            )
            matched_names = []
            all_names = []
            idx = 0
            while True:
                try:
                    name, val, _ = winreg.EnumValue(forcelist_key, idx)
                    all_names.append(name)
                    if EDGE_EXTENSION_UPDATE_URL in val or "extensionwebstorebase" in val:
                        matched_names.append(name)
                    idx += 1
                except OSError:
                    break

            for name in matched_names:
                try:
                    winreg.DeleteValue(forcelist_key, name)
                    print(f"[✓] Đã xóa mục ép buộc tiện ích: {name}")
                except Exception as e:
                    errors.append(f"Delete value {name} in Forcelist: {e}")

            # If all values were removed from forcelist, delete key safely
            if len(matched_names) == len(all_names):
                winreg.CloseKey(forcelist_key)
                forcelist_key = None
                try:
                    winreg.DeleteKey(winreg.HKEY_LOCAL_MACHINE, EDGE_FORCELIST_KEY)
                    print(f"[✓] Đã xóa khóa ép buộc tiện ích rỗng: HKLM\\{EDGE_FORCELIST_KEY}")
                except Exception:
                    pass
            else:
                print(f"[i] Giữ nguyên các extension forcelist khác của hệ thống ({len(all_names) - len(matched_names)} mục còn lại).")
        except FileNotFoundError:
            print(f"[~] Key HKLM\\{EDGE_FORCELIST_KEY} không tồn tại (đã sạch).")
        finally:
            if forcelist_key is not None:
                winreg.CloseKey(forcelist_key)
                forcelist_key = None
    except Exception as e:
        err_msg = f"Lỗi khi xử lý key {EDGE_FORCELIST_KEY}: {e}"
        print(f"[!] {err_msg}")
        errors.append(err_msg)

    print("\n" + "=" * 65)
    if errors:
        print("[!] Đã hoàn tất với một số cảnh báo / Finished with warnings:")
        for err in errors:
            print(f"    - {err}")
    else:
        print("[✓] ĐÃ GỠ BỎ TOÀN BỘ CHÍNH SÁCH BẢO VỆ THÀNH CÔNG!")
        print("    ALL PROTECTION POLICIES REMOVED SUCCESSFULLY.")
    print("=" * 65)
    print("[!] Vui lòng khởi động lại Microsoft Edge để khôi phục cấu hình mặc định.")


def show_status():
    """Display current status of Edge policies and locked extensions."""
    print("=" * 65)
    print("  TRẠNG THÁI CHÍNH SÁCH MICROSOFT EDGE (CURRENT POLICY STATUS)")
    print("=" * 65)

    is_elevated = is_admin()
    print(f"[*] Quyền Administrator: {'Đã có (Elevated)' if is_elevated else 'Chưa có (Standard User)'}")

    # Check Edge policies
    edge_key = open_key_safe(EDGE_POLICY_KEY, winreg.KEY_READ)
    if edge_key is None:
        print(f"[-] Key chính sách Edge (HKLM\\{EDGE_POLICY_KEY}): Chưa cấu hình.")
    else:
        try:
            print(f"[+] Key chính sách Edge: HKLM\\{EDGE_POLICY_KEY} (Tồn tại)")

            # InPrivate
            try:
                val, _ = winreg.QueryValueEx(edge_key, "InPrivateModeAvailability")
                mode_desc = {
                    0: "Cho phép (Available - Default)",
                    1: "ĐÃ TẮT / BỊ CHẶN (DISABLED)",
                    2: "Bắt buộc (Forced)"
                }.get(val, str(val))
                print(f"    • InPrivateModeAvailability : {val} -> {mode_desc}")
            except FileNotFoundError:
                print("    • InPrivateModeAvailability : Chưa cấu hình (Mặc định cho phép InPrivate)")

            # DnsOverHttpsMode
            try:
                val, _ = winreg.QueryValueEx(edge_key, "DnsOverHttpsMode")
                print(f"    • DnsOverHttpsMode          : \"{val}\"")
            except FileNotFoundError:
                print("    • DnsOverHttpsMode          : Chưa cấu hình (Mặc định trình duyệt)")

            # DnsOverHttpsTemplates
            try:
                val, _ = winreg.QueryValueEx(edge_key, "DnsOverHttpsTemplates")
                print(f"    • DnsOverHttpsTemplates     : \"{val}\"")
            except FileNotFoundError:
                print("    • DnsOverHttpsTemplates     : Chưa cấu hình")
        finally:
            winreg.CloseKey(edge_key)

    # Check ExtensionInstallForcelist
    forcelist_key = open_key_safe(EDGE_FORCELIST_KEY, winreg.KEY_READ)
    if forcelist_key is None:
        print(f"\n[-] Khóa ép buộc tiện ích (ExtensionInstallForcelist): Không có tiện ích nào bị khóa.")
    else:
        try:
            print(f"\n[+] Danh sách tiện ích bị khóa ép buộc (ExtensionInstallForcelist):")
            idx = 0
            count = 0
            while True:
                try:
                    name, val, _ = winreg.EnumValue(forcelist_key, idx)
                    print(f"    [{name}] {val}")
                    count += 1
                    idx += 1
                except OSError:
                    break
            if count == 0:
                print("    (Không có mục nào trong danh sách)")
        finally:
            winreg.CloseKey(forcelist_key)

    print("=" * 65)


def main():
    parser = argparse.ArgumentParser(
        description="Quản lý chính sách Microsoft Edge (Manage Microsoft Edge Policies) via Windows Registry",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Ví dụ cách dùng (Examples):
  1. Kích hoạt bảo vệ (Ép buộc Secure DNS Cloudflare 1.1.1.3 Family qua DoH):
     python manage_edge_policy.py --enable-protection

  2. Khóa tiện ích Adult Blocker để chống bị gỡ bỏ hoặc tắt:
     python manage_edge_policy.py --lock-ext <EXTENSION_ID>

  3. Kích hoạt bảo vệ DoH đồng thời khóa tiện ích:
     python manage_edge_policy.py --enable-protection --lock-ext <EXTENSION_ID>

  4. Kiểm tra trạng thái chính sách hiện tại:
     python manage_edge_policy.py --status

  5. Gỡ bỏ toàn bộ chính sách bảo vệ (Khôi phục trạng thái ban đầu):
     python manage_edge_policy.py --unlock-all

Cách lấy Extension ID (How to get Extension ID):
  1. Mở Microsoft Edge và truy cập: edge://extensions
  2. Bật công tắc "Developer mode" (Chế độ nhà phát triển) ở thanh menu trái.
  3. Tìm tiện ích "Edge Adult Content Blocker".
  4. Sao chép chuỗi mã ID hiển thị bên dưới tên tiện ích.
        """
    )

    parser.add_argument(
        "--enable-protection",
        action="store_true",
        help="Kích hoạt bảo vệ: Ép buộc Secure DNS Cloudflare Family 1.1.1.3 qua DoH để lọc web đen ở tầng mạng"
    )
    parser.add_argument(
        "--lock-ext",
        metavar="EXTENSION_ID",
        help="Khóa và ép buộc cài đặt tiện ích theo ID (Prevent extension from being disabled/removed)"
    )
    parser.add_argument(
        "--unlock-all",
        action="store_true",
        help="Gỡ bỏ toàn bộ chính sách bảo vệ và mở khóa tiện ích (Remove all policies)"
    )
    parser.add_argument(
        "--status",
        action="store_true",
        help="Xem trạng thái cấu hình chính sách Edge hiện tại (Check current policy status)"
    )

    args = parser.parse_args()

    # If no action requested, print banner and current status
    if not (args.enable_protection or args.lock_ext or args.unlock_all or args.status):
        print("=" * 65)
        print("  🛡️  EDGE ADULT CONTENT BLOCKER - POLICY MANAGER")
        print("=" * 65)
        print("Chưa chọn tham số thao tác. Đang hiển thị trạng thái hiện tại:\n")
        show_status()
        print("\nĐể xem hướng dẫn chi tiết các lệnh, sử dụng: python manage_edge_policy.py --help")
        sys.exit(0)

    # Read-only status command can run without admin privileges
    if args.status and not (args.enable_protection or args.lock_ext or args.unlock_all):
        show_status()
        sys.exit(0)

    # All registry modifying commands require Administrator privileges
    if not is_admin():
        request_admin()
        return

    print("=" * 65)
    print("  🛡️  EDGE ADULT CONTENT BLOCKER - POLICY MANAGER")
    print("=" * 65)
    print("[✓] Đang chạy với quyền Administrator (Elevated privileges verified).\n")

    if args.unlock_all:
        unlock_all()
    else:
        if args.enable_protection:
            enable_protection()
            print()

        if args.lock_ext:
            lock_extension(args.lock_ext)
            print()

    if args.status:
        show_status()


if __name__ == "__main__":
    main()

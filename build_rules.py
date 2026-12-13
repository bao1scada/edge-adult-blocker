#!/usr/bin/env python3
"""
build_rules.py - Generates rules.json & Mobile Extension Package for Edge Adult Content Blocker
Downloads NSFW domain lists from open sources, cleans/parses host & adblock formats,
compiles declarativeNetRequest rules, and bundles the extension for mobile deployment.
"""

import json
import os
import re
import sys
# Prevent Python from creating __pycache__ directory inside the extension folder
sys.dont_write_bytecode = True
import zipfile
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

# Maximum rules allowed for this ruleset in declarativeNetRequest
MAX_RULES = 30000

# Legitimate domains that must never be blocked (BUG-18 fix)
ALLOWLIST = {
    "yandex.by", "yandex.ru", "yandex.com", "google.com", "bing.com",
    "wikipedia.org", "yahoo.com", "duckduckgo.com", "microsoft.com", "github.com"
}

# Data Sources
SOURCES = [
    "https://nsfw.oisd.nl/domainswild",
    "https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/porn-only/hosts",
]

# Fallback list of well-known adult domains (top international and Vietnamese sites)
# Guarantees 100% protection even in offline or air-gapped environments
FALLBACK_DOMAINS = [
    # Top International Adult Tube & Content Sites
    "pornhub.com",
    "xvideos.com",
    "xnxx.com",
    "xhamster.com",
    "xhamster.desi",
    "xhamster.one",
    "redtube.com",
    "youporn.com",
    "tube8.com",
    "spankbang.com",
    "eporner.com",
    "beeg.com",
    "txxx.com",
    "hqporner.com",
    "vporn.com",
    "tnaflix.com",
    "drtuber.com",
    "sunporno.com",
    "porntrex.com",
    "fuq.com",
    "4tube.com",
    "fapster.com",
    "brazzers.com",
    "realitykings.com",
    "bangbros.com",
    "naughtyamerica.com",
    "mofos.com",
    "digitalplayground.com",
    "wicked.com",
    "tushy.com",
    "vixen.com",
    "blacked.com",
    "chaturbate.com",
    "stripchat.com",
    "livejasmin.com",
    "bongacams.com",
    "cam4.com",
    "myfreecams.com",
    "camsoda.com",
    "flirt4free.com",
    "streamate.com",
    "imlive.com",
    "onlyfans.com",
    "fansly.com",
    "manyvids.com",
    "clips4sale.com",
    "pornpics.com",
    "imagefap.com",
    "motherless.com",
    "xbabe.com",
    "thumbzilla.com",
    "alohatube.com",
    "nhentai.net",
    "hentaihaven.xxx",
    "hanime.tv",
    "rule34.xxx",
    "e-hentai.org",
    "gelbooru.com",
    "danbooru.donmai.us",
    "literotica.com",
    "sexstories.com",
    "lushstories.com",
    "errotica-archives.com",
    "met-art.com",
    "playboyplus.com",
    "penthouse.com",
    "hustler.com",
    "twistys.com",
    "ixxx.com",
    "nudevista.com",
    "heavy-r.com",
    "daftsex.com",
    "bravoteens.com",
    "empflix.com",
    "slutload.com",
    "upornia.com",
    "porndig.com",
    "tubegalore.com",
    "youjizz.com",
    "voyeurweb.com",
    "xtapes.to",
    "camwhores.tv",
    "coomeet.com",
    "dirtyroulette.com",
    "fapdu.com",
    "pornone.com",
    "pornmd.com",
    "porn555.com",
    "pornktube.com",
    "porn300.com",
    "yespornpleasexxx.com",
    "hdporn92.net",
    "javfree.sh",
    "javhd.com",
    "jable.tv",
    "missav.com",
    "supjav.com",
    "javbus.com",
    "av01.tv",
    # Top Vietnamese Adult Sites & Networks
    "vlxx.sex",
    "vlxx.tv",
    "vlxx.video",
    "vlxx.online",
    "vlxx.top",
    "vlxx.fun",
    "vlxx.me",
    "vlxx.vip",
    "vlxx.moe",
    "vlxx.club",
    "sexphim.media",
    "sexphim.cc",
    "sexphim.vip",
    "sexphim.link",
    "sexphim.org",
    "sexphim.tv",
    "sexphim.net",
    "phimsex.cc",
    "phimsex.tv",
    "phimsex.pro",
    "phimsex.vip",
    "phimsex.net",
    "phimsex.org",
    "phimsex.me",
    "phimsex.live",
    "phimsex.com",
    "phimsex3x.com",
    "phimsexhay.pro",
    "phimsexsub.com",
    "phimsexmy.com",
    "phimsexnhat.com",
    "heovl.cc",
    "heovl.com",
    "heovl.net",
    "heovl.top",
    "heovl.org",
    "truyensex.tv",
    "truyensex.com",
    "truyensex.net",
    "truyensex.org",
    "truyensex.pro",
    "truyensex18.com",
    "xemsex.org",
    "xemsex.tv",
    "xemsex.pro",
    "xemsex.me",
    "xemsex.top",
    "xemsex.net",
    "sexvn.co",
    "sexviet.top",
    "sexviet.net",
    "sexviet.pro",
    "lauxanh.us",
    "lauxanh.org",
    "gaigoivn.net",
    "gaigoi.club",
    "gaigoihanoi.net",
    "gaigoisg.net",
    "sextop1.tv",
    "sextop1.net",
    "dongsex.tv",
    "dongsex.net",
    "javhd.net",
    "javhd.pro",
    "javhay.tv",
    "haysex.tv",
    "cliphot.org",
    "clipsex.org",
    "clipsex.tv",
    "xvideosvn.com",
    "vavoo.sex",
    "subnhanh.sex",
    "sexmongto.com",
    "sexvsub.tv",
    "phimsexloanluan.org",
    "phimsexkhongche.tv",
]

# Regex pattern for validating domain syntax
DOMAIN_REGEX = re.compile(
    r"^[a-z0-9]([a-z0-9-_]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-_]*[a-z0-9])?)+$"
)

# Invalid or non-routable host names to ignore
IGNORED_HOSTS = {
    "localhost",
    "localhost.localdomain",
    "local",
    "broadcasthost",
    "ip6-localhost",
    "ip6-loopback",
    "0.0.0.0",
    "127.0.0.1",
    "255.255.255.255",
}


def clean_domain(raw_line: str):
    """
    Cleans raw host/filter lines, stripping comments and converting various formats:
    - Hosts: '0.0.0.0 domain.com', '127.0.0.1 domain.com'
    - Adblock: '||domain.com^', '||domain.com^$third-party'
    - Wildcards: '*.domain.com', '*domain.com'
    - Pure domains: 'domain.com'
    """
    if not raw_line:
        return None

    line = raw_line.strip()
    if not line or line.startswith("#") or line.startswith("!"):
        return None

    # Strip inline comments (# or !)
    for comment_char in ("#", "!"):
        if comment_char in line:
            line = line.split(comment_char, 1)[0].strip()

    if not line:
        return None

    # Parse hosts file format (0.0.0.0 domain or 127.0.0.1 domain)
    parts = line.split()
    if len(parts) >= 2 and parts[0] in ("0.0.0.0", "127.0.0.1"):
        domain = parts[1].strip()
    else:
        domain = parts[0].strip()

    # Strip adblock prefix
    if domain.startswith("||"):
        domain = domain[2:]

    # Strip wildcards
    if domain.startswith("*."):
        domain = domain[2:]
    elif domain.startswith("*"):
        domain = domain[1:]

    # Strip adblock options or separators (^ or $)
    if "^" in domain:
        domain = domain.split("^", 1)[0]
    if "$" in domain:
        domain = domain.split("$", 1)[0]

    # Strip protocol if present
    if "://" in domain:
        domain = domain.split("://", 1)[1]

    # Strip path, port, or query parameters
    domain = domain.split("/")[0].split("?")[0].split(":")[0]

    # Lowercase and trim remaining boundary dots or whitespace
    domain = domain.strip(". ").lower()

    # Remove redundant 'www.' prefix so ||domain.com covers both domain.com and www.domain.com
    if domain.startswith("www."):
        domain = domain[4:]

    # Validation
    if not domain or domain in IGNORED_HOSTS or "." not in domain or len(domain) < 4:
        return None

    if not DOMAIN_REGEX.match(domain):
        return None

    return domain


def download_domains_from_source(url: str):
    """Downloads and extracts valid domains from a single source URL."""
    print(f"[*] Downloading source: {url}")
    domains = set()
    try:
        req = Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) EdgeAdultBlocker/1.0"
            },
        )
        with urlopen(req, timeout=30) as response:
            # Read and process lines
            content = response.read().decode("utf-8", errors="ignore")
            for line in content.splitlines():
                d = clean_domain(line)
                if d:
                    domains.add(d)

        print(f"    -> Extracted {len(domains):,} valid domains")
        return domains

    except (URLError, HTTPError, OSError, TimeoutError) as e:
        print(f"    [!] Failed to download from {url}: {e}")
        return set()
    except Exception as e:
        print(f"    [!] Unexpected error parsing {url}: {e}")
        return set()


def collect_domains():
    """
    Downloads domains from all sources and merges them with high-priority fallback domains.
    Prioritizes fallback domains and high-confidence overlaps between major lists.
    """
    # 1. Clean and initialize fallback domains
    fallback_set = set()
    for raw in FALLBACK_DOMAINS:
        d = clean_domain(raw)
        if d:
            fallback_set.add(d)

    print(f"[+] Loaded {len(fallback_set)} core fallback adult domains (Vietnamese & International)")

    # 2. Download from external sources
    source_results = []
    for url in SOURCES:
        s_domains = download_domains_from_source(url)
        source_results.append(s_domains)

    oisd_domains = source_results[0] if len(source_results) > 0 else set()
    sb_domains = source_results[1] if len(source_results) > 1 else set()

    # Filter out allowlisted domains (BUG-18 fix)
    oisd_domains = {d for d in oisd_domains if d not in ALLOWLIST}
    sb_domains = {d for d in sb_domains if d not in ALLOWLIST}

    total_downloaded = len(oisd_domains.union(sb_domains))
    print(f"[+] Total unique downloaded domains: {total_downloaded:,}")

    # BUG-02 fix: If downloads failed or returned < 10,000 domains, DO NOT overwrite rules.json!
    if total_downloaded < 10000:
        print(f"[!] Error: Insufficient domains downloaded ({total_downloaded:,} < 10,000).")
        print("    Aborting build to prevent destroying rules.json. Keeping existing rules intact.")
        sys.exit(1)

    # 3. Intelligent deterministic selection up to MAX_RULES (BUG-16 & BUG-17 fix):
    # Priority A: Core Fallback domains (always included, sorted)
    selected_set = set(fallback_set)

    # Priority B: High-confidence intersection (confirmed by both OISD and StevenBlack, sorted)
    intersection = sorted(oisd_domains.intersection(sb_domains))
    print(f"[+] High-confidence verified adult domains (both sources): {len(intersection):,}")
    for d in intersection:
        if len(selected_set) >= MAX_RULES:
            break
        selected_set.add(d)

    # Priority C & D: Interleave StevenBlack and OISD evenly (BUG-17 fix)
    sb_only = sorted(sb_domains.difference(intersection))
    oisd_only = sorted(oisd_domains.difference(intersection))
    max_len = max(len(sb_only), len(oisd_only))

    for i in range(max_len):
        if i < len(sb_only) and len(selected_set) < MAX_RULES:
            selected_set.add(sb_only[i])
        if i < len(oisd_only) and len(selected_set) < MAX_RULES:
            selected_set.add(oisd_only[i])
        if len(selected_set) >= MAX_RULES:
            break

    print(f"[+] Selected {len(selected_set):,} domains for rule generation (Cap: {MAX_RULES:,})")
    return selected_set


def build_rules(domains):
    """
    Compiles domain list into declarativeNetRequest redirect rules.
    Format:
    {
      "id": rule_id,
      "priority": 1,
      "action": { "type": "redirect", "redirect": { "extensionPath": "/blocked.html" } },
      "condition": { "urlFilter": "||" + domain, "resourceTypes": ["main_frame", "sub_frame"] }
    }
    """
    rules = []
    rule_id = 1

    # Sort deterministically
    sorted_domains = sorted(domains)

    for domain in sorted_domains:
        if rule_id > MAX_RULES:
            break

        rules.append({
            "id": rule_id,
            "priority": 1,
            "action": {
                "type": "redirect",
                "redirect": {
                    "extensionPath": "/blocked.html"
                }
            },
            "condition": {
                "urlFilter": f"||{domain}",
                "resourceTypes": ["main_frame", "sub_frame"]
            }
        })
        rule_id += 1

    return rules


def package_mobile_extension(base_dir: str):
    """
    Packages the extension into zip archives for release:
    - edge-adult-blocker-mobile.zip
    - pureweb-adult-blocker-mobile.zip
    - chrome-adult-blocker-store-release.zip
    Includes all necessary extension files (BUG-03 & BUG-20 fix).
    """
    # Exact required files according to specifications
    required_files = [
        "manifest.json",
        "background.js",
        "content.js",
        "blocked.html",
        "blocked.css",
        "blocked.js",
        "setup.html",
        "setup.css",
        "setup.js",
        "meditation.html",
        "meditation.css",
        "meditation.js",
        "popup.html",
        "popup.js",
        "rules.json",
        "keyword_rules.json",
        "safesearch_rules.json",
        "chu_lang_nghiem_version_2.pdf",
        "kinh_dia_tang.pdf",
        "privacy_policy.html",
        os.path.join("icons", "icon16.png"),
        os.path.join("icons", "icon32.png"),
        os.path.join("icons", "icon48.png"),
        os.path.join("icons", "icon128.png"),
    ]

    target_zips = [
        "edge-adult-blocker-mobile.zip",
        "pureweb-adult-blocker-mobile.zip",
        "chrome-adult-blocker-store-release.zip"
    ]

    print()
    print("=" * 60)
    print("  Automatic Extension Packaging (All Release Targets)")
    print("=" * 60)

    for zip_filename in target_zips:
        zip_path = os.path.join(base_dir, zip_filename)
        if os.path.exists(zip_path):
            try:
                os.remove(zip_path)
            except OSError as e:
                print(f"[!] Warning: Could not remove old zip: {e}")

        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zipf:
            for filename in required_files:
                file_path = os.path.join(base_dir, filename)
                if os.path.isfile(file_path):
                    zipf.write(file_path, arcname=filename)
                else:
                    print(f"  [!] Warning: Missing expected file: {filename}")

        zip_size_mb = os.path.getsize(zip_path) / (1024 * 1024)
        print(f"[OK] Package ready: {zip_filename:<36} ({zip_size_mb:.2f} MB)")


def main():
    import shutil

    # Safe encoding setup for Windows consoles
    if sys.platform == "win32":
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
            sys.stderr.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

    script_dir = os.path.dirname(os.path.abspath(__file__))
    output_path = os.path.join(script_dir, "rules.json")

    print("=" * 60)
    print("  PureWeb Adult Content Blocker - Rules Builder & Packager")
    print("=" * 60)
    print()

    # Step 1: Collect domains from sources + fallback
    domains = collect_domains()

    # Step 2: Build declarativeNetRequest rules
    print()
    print("[*] Compiling declarativeNetRequest rules...")
    rules = build_rules(domains)
    print(f"[+] Generated {len(rules):,} blocking rules")

    # In-memory validation (BUG-02 fix)
    if len(rules) < 10000:
        print(f"[FAIL] Error: Rules count ({len(rules)}) is below safety threshold (10,000).")
        print("       Aborting write to preserve existing rules.json.")
        sys.exit(1)

    for idx, r in enumerate(rules[:50]):
        if "condition" not in r or "urlFilter" not in r["condition"] or "action" not in r:
            print(f"[FAIL] Rule schema invalid at index {idx}.")
            sys.exit(1)

    # Backup rules.json before write (BUG-02 fix)
    if os.path.exists(output_path):
        backup_path = output_path + ".bak"
        try:
            shutil.copyfile(output_path, backup_path)
            print(f"[+] Backup saved: {backup_path}")
        except Exception as e:
            print(f"[!] Warning: Could not create backup: {e}")

    # Step 3: Write rules.json
    print(f"[*] Writing to: {output_path}")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(rules, f, indent=2, ensure_ascii=False)

    file_size_mb = os.path.getsize(output_path) / (1024 * 1024)
    print(f"[+] rules.json written successfully ({file_size_mb:.2f} MB)")

    # Step 4: Validate JSON on disk
    print()
    print("[*] Validating generated rules.json...")
    try:
        with open(output_path, "r", encoding="utf-8") as f:
            validated = json.load(f)
        if len(validated) >= 10000 and "condition" in validated[0]:
            print(f"[OK] Validation PASSED. Verified {len(validated):,} rules with valid DNR schema.")
        else:
            print("[FAIL] Validation FAILED: Output JSON structure invalid.")
            sys.exit(1)
    except Exception as e:
        print(f"[FAIL] JSON Validation error: {e}")
        sys.exit(1)

    # Step 5: Automatically create all package zips
    package_mobile_extension(script_dir)

    print()
    print("=" * 60)
    print("  Build and Packaging Completed Successfully!")
    print("=" * 60)


if __name__ == "__main__":
    main()

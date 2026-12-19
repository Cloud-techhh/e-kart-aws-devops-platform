# Backend image review — 2026-12-20

The deployed linux/amd64 image at commit `1592994` used Python 3.12.16 on Debian 13.8. Trivy 0.77.0 with unfixed findings included reported 53 package findings across 17 distinct HIGH or CRITICAL CVEs. The table groups packages that share the same advisory. Fixed versions refer to the original distribution and advisory feed.

| Advisory | Severity | Installed packages | Fixed version |
| --- | --- | --- | --- |
| CVE-2024-23342 | HIGH | ecdsa 0.19.2 | None listed |
| CVE-2025-69720 | HIGH | libncursesw6 6.5+20250216-2, libtinfo6 6.5+20250216-2, ncurses-base 6.5+20250216-2, ncurses-bin 6.5+20250216-2 | None listed |
| CVE-2026-119373 | HIGH | libsqlite3-0 3.46.1-7+deb13u2 | None listed |
| CVE-2026-119374 | HIGH | libsqlite3-0 3.46.1-7+deb13u2 | None listed |
| CVE-2026-119379 | HIGH | libsqlite3-0 3.46.1-7+deb13u2 | None listed |
| CVE-2026-119586 | HIGH | libsqlite3-0 3.46.1-7+deb13u2 | None listed |
| CVE-2026-154739 | HIGH | libsqlite3-0 3.46.1-7+deb13u2 | None listed |
| CVE-2026-154740 | HIGH | libsqlite3-0 3.46.1-7+deb13u2 | None listed |
| CVE-2026-16742 | HIGH | libsystemd0 257.13-1~deb13u1, libudev1 257.13-1~deb13u1 | None listed |
| CVE-2026-54369 | HIGH | libacl1 2.3.2-2+b1 | None listed |
| CVE-2026-76642 | HIGH | bsdutils 1:2.41.5-0+deb13u1, libblkid1 2.41.5-0+deb13u1, liblastlog2-2 2.41.5-0+deb13u1, libmount1 2.41.5-0+deb13u1, libsmartcols1 2.41.5-0+deb13u1, libuuid1 2.41.5-0+deb13u1, login 1:4.16.0-2+really2.41.5-0+deb13u1, mount 2.41.5-0+deb13u1, util-linux 2.41.5-0+deb13u1 | None listed |
| CVE-2026-78408 | HIGH | bsdutils 1:2.41.5-0+deb13u1, libblkid1 2.41.5-0+deb13u1, liblastlog2-2 2.41.5-0+deb13u1, libmount1 2.41.5-0+deb13u1, libsmartcols1 2.41.5-0+deb13u1, libuuid1 2.41.5-0+deb13u1, login 1:4.16.0-2+really2.41.5-0+deb13u1, mount 2.41.5-0+deb13u1, util-linux 2.41.5-0+deb13u1 | None listed |
| CVE-2026-78409 | HIGH | bsdutils 1:2.41.5-0+deb13u1, libblkid1 2.41.5-0+deb13u1, liblastlog2-2 2.41.5-0+deb13u1, libmount1 2.41.5-0+deb13u1, libsmartcols1 2.41.5-0+deb13u1, libuuid1 2.41.5-0+deb13u1, login 1:4.16.0-2+really2.41.5-0+deb13u1, mount 2.41.5-0+deb13u1, util-linux 2.41.5-0+deb13u1 | None listed |
| CVE-2026-78410 | HIGH | bsdutils 1:2.41.5-0+deb13u1, libblkid1 2.41.5-0+deb13u1, liblastlog2-2 2.41.5-0+deb13u1, libmount1 2.41.5-0+deb13u1, libsmartcols1 2.41.5-0+deb13u1, libuuid1 2.41.5-0+deb13u1, login 1:4.16.0-2+really2.41.5-0+deb13u1, mount 2.41.5-0+deb13u1, util-linux 2.41.5-0+deb13u1 | None listed |
| CVE-2026-85394 | CRITICAL | python-jose 3.5.0 | None listed |
| CVE-2026-91094 | HIGH | dpkg 1.22.22 | None listed |
| CVE-2026-9538 | HIGH | perl-base 5.40.1-6+deb13u1 | None listed |

## Decisions and validation

- Debian's current slim image still installed the same perl-base and util-linux versions. Both are essential Debian packages. The application does not call their command-line utilities. The previous ECR scan also flagged Perl CVE-2026-148636, CVE-2026-151128 and CVE-2026-151129 without a listed fix. ECR and Trivy use different feeds.
- The digest-pinned Alpine base retains Python 3.12.16 without Perl or the Debian package management, systemd, ACL and mount stack. Keep libuuid 2.42.4-r3 for Python's runtime. SQLite supports Python's sqlite3 module even though the application uses PostgreSQL. Alpine and Debian package coverage differs.
- The first Alpine build needed fixes for CVE-2026-119586 (sqlite-libs 3.54.1-r0 to r1) and CVE-2026-124747 (busybox, busybox-binsh and ssl_client 1.38.0-r9 to r13, fixed from r12). The Dockerfile limits upgrades to those packages. Refresh the base digest and constraints during dependency maintenance.
- JWT support is required. The deployed HS256 configuration works with PyJWT 2.15.1 without python-jose or ecdsa. A disposable test checked a token issued by the old image, invalid input, registration, login, authenticated profile, migrations, product listing and health against local PostgreSQL.
- The final local scan found zero HIGH or CRITICAL entries using `trivy image --scanners vuln --severity HIGH,CRITICAL` without excluding unfixed advisories. Trivy identified Alpine 3.25.1 and scanned OS and Python packages but warned its EOL list lacked Alpine 3.25. Recheck with updated feeds. The CI gate and ignore settings were unchanged.

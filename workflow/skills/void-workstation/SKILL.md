---
name: void-workstation
description: Void Linux workstation guidance for runit services, XBPS packages, and desktop startup and troubleshooting.
---

# Void Linux workstation

## Packages

- Use XBPS on Void Linux. Inspect installed packages with `xbps-query -l` or search repository metadata with `xbps-query -Rs <name>`.
- Use `xbps-install -Su` for a system update. Review proposed removals before confirming `xbps-remove`, especially recursive or orphan removal.

## Services

- Void uses runit. Inspect service definitions under `/etc/sv/` and enabled services in `/var/service/`. Check a service with `sv status <service>`.
- Enable a packaged service by linking its directory from `/etc/sv/` into `/var/service/`. Removing the link disables it. Use `sv up` and `sv down` to control an existing supervised service without changing whether it is enabled.
- Inspect status and logs before changing services. Confirm the requested scope before changes that require elevated privileges or may disrupt availability.

## Desktop

- Use the desktop session or window manager's startup mechanism for user-session applications. Avoid launching a second instance of an application that is already running.
- Prefer XDG configuration, data, and cache directories where the application supports them.
- For desktop issues, verify which session and application are running and inspect their logs. Do not assume a particular compositor, display server, or device setup.

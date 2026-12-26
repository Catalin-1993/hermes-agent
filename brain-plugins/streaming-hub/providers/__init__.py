"""Streaming Hub — provider registry and honest statuses.

A status is computed from things the hub has actually observed, never assumed:

``connected``              a native source answered on the last refresh
``not_connected``          switched off, or an account sign-in that has not been done
``unavailable_in_region``  TMDB's live provider list for the active country does not carry it
``integration_limited``    catalog-only / hand-off services; the normal state for Netflix & co.
``connection_error``       a native source failed on the last refresh

There is no ``authentication_required`` yet because no account sign-in is built; it is listed
so the page can render it the day Plex sign-in lands.
"""

from __future__ import annotations

import re
from typing import Any, Optional

from .defs import BY_ID, PROVIDERS, Provider

STATUS_LABELS = {
    "connected": "Connected",
    "not_connected": "Not connected",
    "authentication_required": "Authentication required",
    "unavailable_in_region": "Unavailable in region",
    "integration_limited": "Integration limited",
    "connection_error": "Connection error",
}

INTEGRATION_LABELS = {
    "native": "Plays in the hub",
    "account": "Account sign-in",
    "catalog": "Catalog only",
    "external": "Opens externally",
}

# Which catalog source feeds each native provider — its health is that source's health.
NATIVE_SOURCE = {"archive": "archive", "youtube": "curated", "custom": "custom", "jellyfin": "jellyfin"}


def norm_name(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", (name or "").lower())


def all_providers() -> tuple[Provider, ...]:
    return PROVIDERS


def get(provider_id: str) -> Optional[Provider]:
    return BY_ID.get(provider_id)


def label(provider_id: str) -> str:
    p = BY_ID.get(provider_id)
    return p.name if p else provider_id.title()


def is_free(provider_id: str) -> bool:
    p = BY_ID.get(provider_id)
    return bool(p and p.free)


def default_services() -> dict[str, dict[str, Any]]:
    return {p.id: {"enabled": p.default_enabled, "paid": not p.free} for p in PROVIDERS}


def tmdb_ids(provider: Provider, region_map: Optional[dict[str, list[int]]]) -> list[int]:
    """TMDB provider ids for ``provider`` in the active country, from the live list."""
    if not region_map:
        return []
    ids: list[int] = []
    for name in provider.tmdb_names:
        ids.extend(region_map.get(norm_name(name)) or [])
    return sorted(set(ids))


def match_tmdb(region_map: dict[str, list[int]]) -> dict[int, str]:
    """TMDB provider id -> hub provider id, for every provider the active country carries."""
    out: dict[int, str] = {}
    for p in PROVIDERS:
        for pid in tmdb_ids(p, region_map):
            out.setdefault(pid, p.id)
    return out


def region_verdict(provider: Provider, region_map: Optional[dict[str, list[int]]]) -> Optional[bool]:
    """True/False when the country is verified either way, None when it cannot be checked."""
    if provider.regions and "*" in provider.regions:
        return True
    if region_map is None or not provider.tmdb_names:
        return None
    return bool(tmdb_ids(provider, region_map))


def describe(
    provider: Provider,
    *,
    services: dict[str, Any],
    region: str,
    region_map: Optional[dict[str, list[int]]],
    source_health: dict[str, Any],
    tmdb_keyed: bool,
) -> dict[str, Any]:
    enabled = bool((services.get(provider.id) or {}).get("enabled"))
    verdict = region_verdict(provider, region_map)

    if verdict is False:
        status, reason = "unavailable_in_region", f"TMDB's provider list for {region} does not include {provider.name}."
    elif provider.integration == "native":
        health = source_health.get(NATIVE_SOURCE.get(provider.id, provider.id)) or {}
        if not enabled:
            status, reason = "not_connected", "Switched off."
        elif health.get("error"):
            status, reason = "connection_error", str(health["error"])
        elif health.get("ok") and health.get("count"):
            status, reason = "connected", f"{health['count']} titles loaded on the last refresh."
        else:
            status, reason = "not_connected", "Not loaded yet."
    elif provider.integration == "account":
        status, reason = "not_connected", "Sign-in for this service is not built yet."
    else:
        status = "integration_limited"
        if provider.integration == "external":
            reason = "No catalog data exists for this service; the hub can only open it."
        elif not tmdb_keyed:
            reason = "Add a TMDB key to see which titles it carries."
        elif verdict is None:
            reason = "Catalog source does not list this service, so availability cannot be shown."
        else:
            reason = "Availability from TMDB; playback opens the service itself."

    return {
        "id": provider.id,
        "name": provider.name,
        "description": provider.description,
        "integration": provider.integration,
        "integrationLabel": INTEGRATION_LABELS[provider.integration],
        "cost": provider.cost,
        "free": provider.free,
        "auth": provider.auth,
        "playback": provider.playback,
        "categories": list(provider.categories),
        "homepage": provider.homepage,
        "note": provider.note,
        "enabled": enabled,
        "status": status,
        "statusLabel": STATUS_LABELS[status],
        "statusReason": reason,
        "region": region,
        "regionVerified": verdict,
    }

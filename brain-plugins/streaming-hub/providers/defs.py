"""Streaming Hub — provider definitions.

Adding a service is one ``_p(...)`` entry here; nothing else in the plugin lists providers.

What a definition may claim is deliberately narrow:

``integration``  how the hub relates to the service
    ``native``    the hub lists and plays its content itself (open streams / official embed)
    ``account``   the service has an official third-party sign-in the hub can use
    ``catalog``   no public API: availability comes from a catalog source, playback is a hand-off
    ``external``  no catalog data either: the hub can only open the service
``regions``      ``("*",)`` only when the service is worldwide by nature. Everything else is
                 ``None`` and gets its countries from TMDB's live provider list at runtime, so
                 the hub never states a country from memory.
``search``       a URL template that opens the service's own search for a title. It is a search
                 hand-off, never presented as a link to the title itself.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

INTEGRATIONS = ("native", "account", "catalog", "external")
COSTS = ("free", "ads", "subscription", "mixed")


@dataclass(frozen=True)
class Provider:
    id: str
    name: str
    description: str
    integration: str
    cost: str
    auth: str  # none | preference | plex_pin
    playback: str  # in_app | embed | handoff
    categories: tuple[str, ...]
    homepage: str
    search: Optional[str] = None
    tmdb_names: tuple[str, ...] = ()
    regions: Optional[tuple[str, ...]] = None
    note: str = ""
    default_enabled: bool = False

    @property
    def free(self) -> bool:
        return self.cost in {"free", "ads"}


_NO_API = "No public API or third-party sign-in. Titles are matched through TMDB and open in the service's own app or site."
_FREE_NO_API = "No public catalog API. Titles are matched through TMDB and open on the service's own site."


def _p(id: str, name: str, description: str, **kw) -> Provider:
    return Provider(id=id, name=name, description=description, **kw)


PROVIDERS: tuple[Provider, ...] = (
    # ---- sources the hub plays itself -------------------------------------------------
    _p("archive", "Internet Archive", "Public-domain and openly licensed films, streamed from archive.org.",
       integration="native", cost="free", auth="none", playback="in_app", categories=("movies",),
       homepage="https://archive.org/details/feature_films", search="https://archive.org/search?query={q}",
       regions=("*",), default_enabled=True,
       note="Plays inside the hub. Picture size is read from the file itself; most titles are SD."),
    _p("youtube", "YouTube", "Official uploads played through YouTube's own embedded player.",
       integration="native", cost="ads", auth="none", playback="embed", categories=("movies", "trailers"),
       homepage="https://www.youtube.com", search="https://www.youtube.com/results?search_query={q}",
       tmdb_names=("YouTube",), regions=("*",), default_enabled=True,
       note="Only a short hand-picked list without a key; trailers arrive through TMDB. Playback is YouTube's player, so its quality menu and ads apply."),
    _p("custom", "Your sources", "YouTube channels, Internet Archive collections and video feeds you added in Setup.",
       integration="native", cost="free", auth="none", playback="in_app", categories=("movies", "shows"),
       homepage="https://archive.org", regions=("*",), default_enabled=True,
       note="Add them in Setup. Only sources that publish a feed or an API can be added; web pages are not scraped."),
    _p("jellyfin", "Jellyfin", "Films and series from your own Jellyfin server.",
       integration="native", cost="free", auth="none", playback="in_app", categories=("movies", "shows"),
       homepage="https://jellyfin.org", regions=("*",), default_enabled=True,
       note="Connect your server in Setup. Everything on it plays inside the hub."),
    # ---- official third-party sign-in exists ------------------------------------------
    _p("plex", "Plex", "Free ad-supported films and shows, plus your own Plex server library.",
       integration="account", cost="ads", auth="plex_pin", playback="handoff", categories=("movies", "shows", "live"),
       homepage="https://watch.plex.tv", search="https://watch.plex.tv/search?q={q}", tmdb_names=("Plex", "Plex Channel"),
       note="Plex offers an official PIN sign-in. It is not built yet, so Plex currently works as a catalog entry with a hand-off."),
    # ---- subscription services: catalog + hand-off ------------------------------------
    _p("netflix", "Netflix", "Subscription films and series.", integration="catalog", cost="subscription",
       auth="preference", playback="handoff", categories=("movies", "shows"), homepage="https://www.netflix.com",
       search="https://www.netflix.com/search?q={q}", tmdb_names=("Netflix", "Netflix Standard with Ads"), note=_NO_API),
    _p("prime", "Prime Video", "Amazon's subscription catalog, plus rentals and purchases.", integration="catalog",
       cost="mixed", auth="preference", playback="handoff", categories=("movies", "shows", "sports"),
       homepage="https://www.primevideo.com", search="https://www.primevideo.com/search?phrase={q}",
       tmdb_names=("Amazon Prime Video", "Amazon Prime Video with Ads", "Amazon Video"), note=_NO_API),
    _p("disney", "Disney+", "Disney, Pixar, Marvel, Star Wars and National Geographic.", integration="catalog",
       cost="subscription", auth="preference", playback="handoff", categories=("movies", "shows"),
       homepage="https://www.disneyplus.com", search="https://www.disneyplus.com/search?q={q}",
       tmdb_names=("Disney Plus",), note=_NO_API),
    _p("max", "HBO Max", "HBO, Warner Bros. and Discovery programming (formerly Max).", integration="catalog",
       cost="subscription", auth="preference", playback="handoff", categories=("movies", "shows"),
       homepage="https://www.hbomax.com", tmdb_names=("HBO Max", "Max", "HBO Max Amazon Channel"), note=_NO_API),
    _p("appletv", "Apple TV", "Apple's originals, plus the Apple TV store for rentals and purchases.",
       integration="catalog", cost="mixed", auth="preference", playback="handoff", categories=("movies", "shows"),
       homepage="https://tv.apple.com", search="https://tv.apple.com/search?term={q}",
       tmdb_names=("Apple TV Plus", "Apple TV+", "Apple TV"), note=_NO_API),
    _p("paramount", "Paramount+", "Paramount, CBS, Nickelodeon and Showtime programming.", integration="catalog",
       cost="subscription", auth="preference", playback="handoff", categories=("movies", "shows", "sports"),
       homepage="https://www.paramountplus.com", tmdb_names=("Paramount Plus", "Paramount+ with Showtime"), note=_NO_API),
    _p("peacock", "Peacock", "NBCUniversal's streaming service.", integration="catalog", cost="subscription",
       auth="preference", playback="handoff", categories=("movies", "shows", "sports"),
       homepage="https://www.peacocktv.com", tmdb_names=("Peacock", "Peacock Premium", "Peacock Premium Plus"), note=_NO_API),
    _p("skyshowtime", "SkyShowtime", "Sky, Paramount and Universal programming for parts of Europe.",
       integration="catalog", cost="subscription", auth="preference", playback="handoff", categories=("movies", "shows"),
       homepage="https://www.skyshowtime.com", tmdb_names=("SkyShowtime",), note=_NO_API),
    _p("wow", "WOW", "Sky's streaming service in Germany.", integration="catalog", cost="subscription",
       auth="preference", playback="handoff", categories=("movies", "shows", "sports"), homepage="https://www.wowtv.de",
       tmdb_names=("WOW", "Sky Go"), note=_NO_API),
    _p("now", "NOW", "Sky's streaming service in the United Kingdom.", integration="catalog", cost="subscription",
       auth="preference", playback="handoff", categories=("movies", "shows", "sports"), homepage="https://www.nowtv.com",
       tmdb_names=("Now TV", "Now TV Cinema", "NOW"), note=_NO_API),
    _p("discovery", "discovery+", "Reality, documentary and lifestyle programming.", integration="catalog",
       cost="subscription", auth="preference", playback="handoff", categories=("shows",),
       homepage="https://www.discoveryplus.com", tmdb_names=("Discovery+", "Discovery Plus", "discovery+"), note=_NO_API),
    _p("crunchyroll", "Crunchyroll", "Anime series and films.", integration="catalog", cost="subscription",
       auth="preference", playback="handoff", categories=("shows", "anime"), homepage="https://www.crunchyroll.com",
       search="https://www.crunchyroll.com/search?q={q}", tmdb_names=("Crunchyroll",), note=_NO_API),
    _p("mubi", "MUBI", "Curated arthouse and international cinema.", integration="catalog", cost="subscription",
       auth="preference", playback="handoff", categories=("movies",), homepage="https://mubi.com",
       tmdb_names=("MUBI",), note=_NO_API),
    _p("dazn", "DAZN", "Live and on-demand sport.", integration="external", cost="subscription", auth="preference",
       playback="handoff", categories=("sports", "live"), homepage="https://www.dazn.com",
       note="No public API and no catalog source covers live sport. The hub can only open DAZN."),
    # ---- free and ad-supported services: catalog + hand-off ---------------------------
    _p("plutotv", "Pluto TV", "Free ad-supported channels and on-demand titles.", integration="catalog", cost="ads",
       auth="none", playback="handoff", categories=("movies", "shows", "live"), homepage="https://pluto.tv",
       tmdb_names=("Pluto TV",), note=_FREE_NO_API, default_enabled=True),
    _p("tubi", "Tubi", "Free ad-supported films and series.", integration="catalog", cost="ads", auth="none",
       playback="handoff", categories=("movies", "shows"), homepage="https://tubitv.com",
       search="https://tubitv.com/search/{q}", tmdb_names=("Tubi TV", "Tubi"), note=_FREE_NO_API, default_enabled=True),
    _p("rakuten", "Rakuten TV", "A free ad-supported section alongside rentals and purchases.", integration="catalog",
       cost="mixed", auth="none", playback="handoff", categories=("movies", "shows"), homepage="https://www.rakuten.tv",
       tmdb_names=("Rakuten TV",), note=_FREE_NO_API),
    _p("roku", "The Roku Channel", "Free ad-supported films, series and channels.", integration="catalog", cost="ads",
       auth="none", playback="handoff", categories=("movies", "shows", "live"),
       homepage="https://therokuchannel.roku.com", tmdb_names=("The Roku Channel",), note=_FREE_NO_API),
    _p("ard", "ARD Mediathek", "German public broadcaster ARD's on-demand library and live channels.",
       integration="catalog", cost="free", auth="none", playback="handoff", categories=("movies", "shows", "live"),
       homepage="https://www.ardmediathek.de", search="https://www.ardmediathek.de/suche/{q}",
       tmdb_names=("ARD Mediathek", "ARD Plus"), note=_FREE_NO_API),
    _p("zdf", "ZDF", "German public broadcaster ZDF's on-demand library and live channels.", integration="catalog",
       cost="free", auth="none", playback="handoff", categories=("movies", "shows", "live"), homepage="https://www.zdf.de",
       tmdb_names=("ZDF",), note=_FREE_NO_API),
    _p("arte", "ARTE", "The Franco-German culture channel's films, documentaries and concerts.", integration="catalog",
       cost="free", auth="none", playback="handoff", categories=("movies", "shows", "live"), homepage="https://www.arte.tv",
       tmdb_names=("Arte", "ARTE"), note=_FREE_NO_API),
    _p("joyn", "Joyn", "ProSiebenSat.1's free streaming service, with a paid tier.", integration="catalog", cost="mixed",
       auth="none", playback="handoff", categories=("movies", "shows", "live"), homepage="https://www.joyn.de",
       tmdb_names=("Joyn", "Joyn Plus"), note=_FREE_NO_API),
    _p("servustv", "ServusTV On", "ServusTV's free library and live channel.", integration="external", cost="free",
       auth="none", playback="handoff", categories=("shows", "sports", "live"), homepage="https://www.servustv.com",
       tmdb_names=("ServusTV", "ServusTV On"), note="No catalog source lists it reliably. The hub can only open ServusTV On."),
    _p("bbciplayer", "BBC iPlayer", "The BBC's on-demand library and live channels.", integration="catalog", cost="free",
       auth="none", playback="handoff", categories=("movies", "shows", "live"), homepage="https://www.bbc.co.uk/iplayer",
       search="https://www.bbc.co.uk/iplayer/search?q={q}", tmdb_names=("BBC iPlayer",),
       note=_FREE_NO_API + " The BBC requires a UK TV licence to watch."),
    _p("itvx", "ITVX", "ITV's free ad-supported library and live channels.", integration="catalog", cost="ads",
       auth="none", playback="handoff", categories=("movies", "shows", "live"), homepage="https://www.itv.com",
       tmdb_names=("ITVX",), note=_FREE_NO_API),
    _p("channel4", "Channel 4", "Channel 4's free ad-supported library and live channels.", integration="catalog",
       cost="ads", auth="none", playback="handoff", categories=("movies", "shows", "live"),
       homepage="https://www.channel4.com", tmdb_names=("Channel 4",), note=_FREE_NO_API),
    _p("samsungtvplus", "Samsung TV Plus", "Free ad-supported channels on Samsung devices.", integration="external",
       cost="ads", auth="none", playback="handoff", categories=("live",), homepage="https://www.samsungtvplus.com",
       note="Built for Samsung devices. No catalog source and no general web player, so the hub can only open its site."),
    _p("lgchannels", "LG Channels", "Free ad-supported channels on LG televisions.", integration="external", cost="ads",
       auth="none", playback="handoff", categories=("live",), homepage="https://www.lg.com",
       note="Available on LG televisions only. The hub lists it for completeness and cannot open or play it."),
)

BY_ID: dict[str, Provider] = {p.id: p for p in PROVIDERS}

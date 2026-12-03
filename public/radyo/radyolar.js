// 2026-12-02 (owner "UYGULA" step 3): general radios (Turkish + Berlin/German) – free public live streams of the stations themselves
// (addresses from the open directory radio-browser.info, each one tested 02.12.2026 over https: answers with audio).
// Name + website of every station are shown. If a station objects, remove it here.
// The page CSP (public/_headers, block /radyo/*) allows https audio of any host, because the streams redirect to changing servers.
// Not taken: Metropol FM AAC address (error 412), http-only addresses (do not play on https pages).
window.MK_RADIOS = [
  { name: "Metropol FM", group: "Türkçe", url: "https://metropolfm.streamabc.net/77_8dsw7gc1qgz6_lc0t-mp3-256-6796112", web: "https://www.metropolfm.de/" },
  { name: "TRT FM", group: "Türkçe", url: "https://trt.radyotvonline.net/trtfm", web: "https://www.trtdinle.com/" },
  { name: "TRT Radyo 1", group: "Türkçe", url: "https://trt.radyotvonline.net/trt1", web: "https://www.trtdinle.com/" },
  { name: "TRT Türkü", group: "Türkçe", url: "https://rd-trtturku.medya.trt.com.tr/master_128.m3u8", web: "https://www.trtdinle.com/" },
  { name: "TRT Nağme", group: "Türkçe", url: "https://rd-trtnagme.medya.trt.com.tr/master.m3u8", web: "https://www.trtdinle.com/" },
  { name: "Power Türk", group: "Türkçe", url: "https://live.powerapp.com.tr/powerturk/abr/powerturk/128/playlist.m3u8", web: "https://www.powerapp.com.tr/" },
  { name: "Kral FM", group: "Türkçe", url: "https://dygedge2.radyotvonline.net/kralfm/playlist.m3u8", web: "https://www.kralmuzik.com.tr/" },
  // 2026-12-03: Süper FM + Joy Türk (streamtheworld) send only ~2 s of sound outside Türkiye (all their addresses, tested 30 s) – hidden until a working address is found
  // { name: "Süper FM", group: "Türkçe", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/SUPER_FM_SC", web: "https://www.superfm.com.tr/" },
  { name: "Best FM", group: "Türkçe", url: "https://ssldyg.radyotvonline.com/best/bestfm.stream/playlist.m3u8", web: "https://www.bestfm.com.tr/" },
  // { name: "Joy Türk", group: "Türkçe", url: "https://playerservices.streamtheworld.com/api/livestream-redirect/JOY_TURK_SC", web: "https://www.joyturk.com.tr/" },
  // 2026-12-03: the main Fenomen channel answers 404 now -> "Fenomen Türk" of the same station (tested 30 s)
  { name: "Radyo Fenomen", group: "Türkçe", url: "https://live.radyofenomen.com/fenomenturk/128/icecast.audio", web: "https://www.radyofenomen.com/" },
  { name: "104.6 RTL", group: "Berlin · Deutsch", url: "https://stream.104.6rtl.com/rtl-live/mp3-192/web/", web: "https://www.104.6rtl.com/" },
  { name: "98.8 KISS FM", group: "Berlin · Deutsch", url: "https://stream.kissfm.de/kissfm/mp3-128/web/", web: "https://www.kissfm.de/" },
  { name: "ENERGY Berlin", group: "Berlin · Deutsch", url: "https://frontend.streamonkey.net/energy-berlin/stream/mp3", web: "https://www.energy.de/berlin" },
  { name: "rbb 88.8", group: "Berlin · Deutsch", url: "https://dispatcher.rndfnk.com/rbb/rbb888/live/mp3/mid", web: "https://www.rbb888.de/" },
  { name: "radioeins", group: "Berlin · Deutsch", url: "https://dispatcher.rndfnk.com/rbb/radioeins/live/mp3/mid", web: "https://www.radioeins.de/" },
  { name: "Fritz", group: "Berlin · Deutsch", url: "https://dispatcher.rndfnk.com/rbb/fritz/live/mp3/mid", web: "https://www.fritz.de/" },
  { name: "rbb24 Inforadio", group: "Berlin · Deutsch", url: "https://dispatcher.rndfnk.com/rbb/inforadio/live/mp3/mid", web: "https://www.inforadio.de/" },
  { name: "Antenne Brandenburg", group: "Berlin · Deutsch", url: "https://dispatcher.rndfnk.com/rbb/antennebrandenburg/live/mp3/mid", web: "https://www.antennebrandenburg.de/" },
  { name: "Berliner Rundfunk 91.4", group: "Berlin · Deutsch", url: "https://stream.berliner-rundfunk.de/brf/mp3-128/web/", web: "https://www.berliner-rundfunk.de/" },
  { name: "Star FM Berlin", group: "Berlin · Deutsch", url: "https://stream.starfm.de/berlin/mp3-192/web/", web: "https://www.starfm.de/" },
  { name: "94,3 rs2", group: "Berlin · Deutsch", url: "https://stream.rs2.de/rs2/mp3-128/web/", web: "https://www.rs2.de/" },
  { name: "JAM FM", group: "Berlin · Deutsch", url: "https://stream.jam.fm/jamfm-live/mp3-128/web/", web: "https://www.jam.fm/" },
  { name: "Radio Teddy (Kinder)", group: "Berlin · Deutsch", url: "https://streamtdy.ir-media-tec.com/live/mp3-128/web/play.mp3", web: "https://www.radioteddy.de/" },
  { name: "WDR COSMO", group: "Deutschland", url: "https://wdr-cosmo-live.icecastssl.wdr.de/wdr/cosmo/live/mp3/128/stream.mp3", web: "https://www.cosmo.de/" },
  { name: "Deutschlandfunk", group: "Deutschland", url: "https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3?aggregator=web", web: "https://www.deutschlandfunk.de/" },
  { name: "Deutschlandfunk Kultur", group: "Deutschland", url: "https://st02.sslstream.dlf.de/dlf/02/128/mp3/stream.mp3?aggregator=web", web: "https://www.deutschlandfunkkultur.de/" },
];

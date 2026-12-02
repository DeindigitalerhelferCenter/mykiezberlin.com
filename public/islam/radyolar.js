// 2026-12-02 (owner "UYGULA 3"): checked religious radio streams (found in the open directory radio-browser.info,
// each stream tested on 02.12.2026: answers with audio). Only https streams (http does not play on https pages).
// Left out: Şafak Radyo (no answer), MealFM (stream belongs to another station), Gözyaşı FM / Enderun FM / SadaQuran (http only).
// A new radio also needs its host in public/_headers (block /islam/*: media-src, and connect-src for .m3u8).
window.MK_RADIOS = [
  { name: "Diyanet Radyo", group: "Resmî", url: "https://eustr73.mediatriple.net/videoonlylive/mtikoimxnztxlive/broadcast_5e3c1171d7d2a.smil/playlist.m3u8", web: "https://www.diyanetradyo.com/" },
  { name: "Diyanet Kur'an Radyo", group: "Resmî", url: "https://eustr73.mediatriple.net/videoonlylive/mtikoimxnztxlive/broadcast_5e3c14192aa92.smil/playlist.m3u8", web: "https://www.diyanetkuranradyo.com/" },
  { name: "Akra FM", group: "Radyolar", url: "https://d3r5bwwuab2v60.cloudfront.net/akracanli2/_definst_/livestream_aac/playlist.m3u8", web: "https://www.akradyo.net/" },
  { name: "Mekke FM", group: "Radyolar", url: "https://radyodinle.cansuyufm.com/17175/stream", web: "https://www.cansuyufm.com/" },
  { name: "Radyo Nebi", group: "Radyolar", url: "https://anadolu.liderhost.com.tr/9006/stream", web: "https://www.nebifm.net/" },
  { name: "İhya FM", group: "Radyolar", url: "https://radyo.yayin.com.tr:2727/stream", web: "https://ihyafm.com.tr/" },
  { name: "Gül FM", group: "Radyolar", url: "https://yayin2.canliyayin.org:10989/;", web: "http://www.radyogul.com.tr/" },
  { name: "Hedef Radyo", group: "Radyolar", url: "https://ssldyg.radyotvonline.com/live/hedefradyo.stream/playlist.m3u8", web: "https://hedefradyo.com/" },
  { name: "Konya İsra FM", group: "Radyolar", url: "https://yayin2.canliyayin.org:8210/;stream", web: "https://www.israfm.com/" },
];

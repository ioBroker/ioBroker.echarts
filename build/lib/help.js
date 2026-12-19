"use strict";
/**
 * The answer of the message `help`: what the instance answers, written for AI agents (e.g. ioBroker.pi-agent, or
 * the MCP server with `send_to`) and script authors. Keep it in sync with the message handler in main.ts and
 * with `EchartsOptions` in types.d.ts.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.HELP = exports.COMMANDS = void 0;
/** Every command the message handler answers; `write` = the command changes something */
exports.COMMANDS = [
    { command: 'help', write: false },
    { command: 'send', write: true },
    { command: 'getStateUsages', write: false },
];
exports.HELP = `ioBroker.echarts: charts (Apache ECharts) of the history of states, configured as presets in its admin tab and
shown in vis, Aura, admin and other dashboards. A preset is an object of type "chart" below echarts.0 (e.g.
echarts.0.Temperatures; folders group them): it holds the states (lines), the time range and the look. An agent can
render a preset on the server to an image (PNG, JPG, SVG) or a PDF and send it, e.g. with telegram or email.
Presets are made and changed in the editor of the admin tab "Charts", not by messages.

Commands (sendTo echarts.0):
- send {preset, renderer?, width?, height?, background?, theme?, title?, quality?, compressionLevel?, filters?,
  fileOnDisk?, fileName?, cache?, forceRefresh?}: renders the preset with its current data:
  {data: "data:image/png;base64,...", contentType: "image/png", file?: "echarts.0/<fileName>"} or {error}. data is
  a data URL of the file (image, url and file parameters of other adapters take it as it is), contentType and file
  are the fields of the shared catalog of ioBroker.assistant for pictures; file only with fileName, and not for a
  picture kept by cache.
  - preset (required): the ID of a preset object; without "echarts." in front, "echarts.0." is added
    (so "Temperatures" = echarts.0.Temperatures). An unknown preset is answered with
    {error: "Unknown preset ..."}: look the ID up first (objects of type chart below echarts.0).
    Or a chart of its own, without a preset object (then do not use cache), e.g. the outside temperature of today
    at 21:00: {l: [{id: "alias.0.Outside.Temperature"}], range: 1260, title: "Outside today"}
    - l (required): the lines, each {id, name?, unit?, color?, instance?}. The state needs its history logged.
      instance: the history adapter, e.g. "system.adapter.influxdb.0" (default: the default history of the
      system settings). unit: default the unit of the state.
    - range: minutes back from the end (1440 = 24 h; "today so far" = the minutes since midnight), relativeEnd:
      "now" (default) ends now. relativeEnd "today" ends at midnight and draws the last value on until then: not
      for a chart of today so far.
    - A fixed time instead: timeType "static", start and end as "YYYY-MM-DD", start_time and end_time as
      "HH:MM" (default 00:00 and 24:00), in the time zone of the ioBroker host; e.g. yesterday: start and end
      the date of yesterday.
    - title: shown in the chart. Further fields as in native.data of a preset (the editor writes them).
  - renderer: svg (default), png, jpg or pdf. png, jpg and pdf need the module canvas on the host; without it
    they fail and only svg works (the log of echarts.0 says so at its start).
  - width (default 1024), height (default 300): size in pixels.
  - background: a CSS color, e.g. "#ffffff". Without it the chart is transparent: a PNG shows the background of
    the viewer, a JPG turns black. For a picture to send give a background, white for theme light.
  - theme: light (default) or dark (the colors of texts and axes; svg with dark and no background: black).
    themeType is the old name of theme.
  - title: title of a PDF document (default "ioBroker Chart"). quality: of a JPG, 0-1 (default 0.8).
    compressionLevel: of a PNG, 0-9 (default 3). filters: PNG filters of node-canvas (bit mask).
  - fileOnDisk: also write the file to this path on the ioBroker host (e.g. /tmp/chart.png), for adapters that
    send a file from the disk.
  - fileName: also write the file into the files of echarts.0 (e.g. "charts/temp.png"), reachable with the web
    adapter as http(s)://<host>:<port of web>/echarts.0/charts/temp.png.
  - cache: seconds to keep the picture of this preset; a send with cache for the same preset within that time
    gets the kept one, whatever its other options (default 0 = render every time). forceRefresh true: render
    anyway.
  The same message twice within 0.3 s is answered only once. On a failure the answer is {error} with the reason
  as text (e.g. the module canvas is missing: try renderer svg).
- getStateUsages {ids?, lang?}: which presets use which states (for admin): {version: 1, usages: [{id, access:
  ["read"], where, objectId, link}]}. where = folders, chart, line (or marking value, X-axis ticks) in lang;
  objectId = the preset; link = "#tab-echarts/<preset ID>". With ids only the usages of these IDs.

To send a chart with a messenger: render it with renderer png, a background (e.g. "#ffffff") and fileName (e.g.
"agent/chart.png"), then let the messenger send the file of the answer, e.g. sendTo telegram.0 send {text:
"iobfile://echarts.0/agent/chart.png", caption: "...", user?}. A messenger on the same host can also take a
fileOnDisk path. The answer data is the whole picture as text: never repeat it.

How to talk to the user:
- Ask which chart, if not clear, and name it by the name of its preset (common.name), not by its ID. When the user
  names states and a time instead of a chart (e.g. "the outside temperature of today"), draw a chart of its own:
  find the state first, do not guess its ID.
- Ask where to send it (which messenger, which chat or recipient) before sending; a picture of the house's data
  goes only to the people the user names.
- To change what a chart shows (states, time range), the user edits the preset in the admin tab "Charts".`;
//# sourceMappingURL=help.js.map
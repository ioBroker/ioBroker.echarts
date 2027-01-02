# Older changes
## 6.6.2 (2026-12-11)
* (@GermanBluefox) Contains the changes of 6.6.1, which was not published

## 6.6.1 (2026-12-11)
* (@GermanBluefox) Live update does not start a new read while the previous one is still running (#1325)
* (@GermanBluefox) admin shows where the charts use states (message `getStateUsages`)

## 6.6.0 (2026-11-23)
* (@GermanBluefox) The answer of `send` also carries `contentType` and, with `fileName`, `file` (the fields for pictures of the shared catalog of ioBroker.assistant); `data` stays a data URL
* (GermanBluefox) The preset editor has a switch "Auto preview" and a button "Update preview": with the switch off, the preview is updated only by the button; with the switch on, the preview waits briefly after a change so fast changes cause only one reload (#1323)

## 6.5.1 (2026-11-20)
- (@GermanBluefox) The help for AI agents describes charts without a preset (states and time range in the message), e.g. "the outside temperature of today", and how to send a chart with a messenger
- (@GermanBluefox) Fixed: the message "send" with renderer "pdf" now answers with the PDF instead of never answering; a failure while rendering or writing `fileOnDisk` is answered as an error as well
- (@GermanBluefox) Fixed: the message "send" now answers errors with their text instead of an empty object
- (@GermanBluefox) Fixed: the message "send" with an unknown preset now answers with an error instead of no answer at all

## 6.5.0 (2026-11-19)
- (@GermanBluefox) Added the message "help": a description of all messages for AI agents (e.g. pi-agent), and common.supportedMessages.help

## 6.4.1 (2026-11-17)
- (@GermanBluefox) Fixed the build with echarts-for-react 3.1.0: version 6.4.0 failed to build and was not published, this version contains its changes

## 6.4.0 (2026-11-17)
- (@GermanBluefox) A chart can show an arrow at each side that moves the time range by its own length: a week back for "7 days", the month before for "this month". After a click into the chart the arrow keys ← and → do the same. The option "Show arrows for the previous and next period" is in the time settings of the preset; it works for lines and for bars, which stay on their raster of days, weeks or months. Stepping forward back to the present brings the live update back
- (@GermanBluefox) Added the short form of the web component manifests (tag, name, icon, size) to `common.webComponents`, so that hosts like Aura can list the components before the adapter is installed; the build writes it with `iob-web-components sync-io-package`
- (@GermanBluefox) Updated packages
- (@GermanBluefox) The editor lists the states of a running history instance from its answer to `getEnabledDPs` and no longer only from `common.custom`, so the states that the recorder selects by itself appear as well

## 6.3.0 (2026-11-09)
- (@GermanBluefox) Added web component `<iob-echarts-chart>` for Aura and other hosts (`common.webComponents`)
- (@GermanBluefox) Fixed: a chart drawn without iframe kept the first fixed time range and ignored every later one

## 6.2.0 (2026-11-09)
* (GermanBluefox) Bars and lines can be combined in one chart: changing the type of one line no longer changes all the others, and the lines are drawn on their own time axis over the bars (#1319)
* (GermanBluefox) Bars can be drawn stacked, side by side or overlapping: overlapping bars all start at zero, so a color with transparency shows the bars behind them (#1318)
* (GermanBluefox) The chart no longer fails with "Show sum over the stack" if the automatic grid padding is off, and the sum disappears when the option is switched off
* (GermanBluefox) The tooltip can show only the line nearest to the mouse instead of all lines, for charts with many lines (#1280)

## 6.1.0 (2026-10-30)
* (GermanBluefox) Ask before unsaved preset changes are lost by reloading or leaving the editor (#1290)
* (GermanBluefox) Bars per day, week or month show the right values after a switch of the daylight saving time. The history adapter split the range into equally long intervals, so after the 25-hour day every value written at 23:59:59 was shown one day later and the day of the switch stayed empty. The chart now sends the borders of its bars along; this needs ioBroker.sql, ioBroker.history or ioBroker.influxdb with `@iobroker/aggregate` 1.1 (#1311)
* (GermanBluefox) Copying a preset of an older version does not break the editor anymore: the copy was stored without any lines, and the "Diagrams" tab stayed empty every time it was opened. A preset without lines opens as an empty one now (#1285)
* (GermanBluefox) A line with a thickness stored as text, e.g. "3", is clipped at the border of the grid again instead of being drawn over the X-axis (#1284)
* (GermanBluefox) The CSV export keeps its line breaks in Firefox: the file was a `data:` URL, from which Firefox removes them, and a `#` in an ID cut the file off (#1282)
* (GermanBluefox) "Digits after comma" of a line can be emptied again to use the setting of the chart, and 0 is shown as 0 instead of an empty field. The empty field shows which value is used instead (#1288)
* (GermanBluefox) The chart and the preview opened through the web adapter under the admin address (`/adapter/echarts/...`) move to the address of the web adapter on any port, not only on 8082. The preview offers the link over the own host first, so it also works behind a reverse proxy, and a copied link is absolute (#1273, #1230)
* (GermanBluefox) Every color of the chart (background, title, labels, ticks, grid, legend, bar labels, border and buttons) can get an own value for the dark theme. With the theme "auto", a chart in vis-2 can thus be adjusted to the light and the dark mode; empty, the color stays the same in both (#1312)

## 6.0.0 (2026-10-14)
- (@GermanBluefox) Added chart mode "Gauge" (rings or pointers)
- (@GermanBluefox) Added chart mode "Donut"
- (@GermanBluefox) Added "Chart mode" setting (Mixed, Donut, Bar, Radar, Gauge); "One bar per line" and "polar" lines are migrated
- (@GermanBluefox) Added vis-2 widget "E-Charts time range"
- (@GermanBluefox) vis-2 and devices widgets can draw the chart without an iframe (experimental)
- (@GermanBluefox) The time range can be passed in the URL hash and changed without reload
- (@GermanBluefox) Fixed: dark chart in vis-2 was shown on a white background
- (@GermanBluefox) Fixed: chart in vis-2 did not follow theme changes
- (@GermanBluefox) Fixed: "undefined" after values without unit
- (@GermanBluefox) Fixed: overlapping labels in the gauge
- (@GermanBluefox) Fixed: radar axes were labelled "undefined"
- (@GermanBluefox) Gauge uses Min/Max of the lines; empty scale ends follow the values
- (@GermanBluefox) Fixed: gauge showed zero for lines with aggregation other than "current"
- (@GermanBluefox) Settings that have no effect in the current chart mode are hidden
- (@GermanBluefox) Only "standard" and "JSON" sources are offered where no history is read; any state can be selected there
- (@GermanBluefox) JSON source works for current-value charts
- (@GermanBluefox) Fixed: chart without iframe kept growing or crashed on early time range
- (@GermanBluefox) Fixed: switching the chart mode left parts of the old chart
- (@GermanBluefox) Fixed: line ID field lost focus while typing
- (@GermanBluefox) Fixed: chart setting "After comma" was ignored
- (@GermanBluefox) Fixed: dropdown tooltip covered the open list
- (@GermanBluefox) Fixed missing translations of slider labels
- (@GermanBluefox) Source "standard" can be selected in the opened line too; history sources show the adapter icon
- (@GermanBluefox) "Expand all" / "Collapse all" are shown for a single entry too
- (@GermanBluefox) Added widget description to the vis-2 palette tooltip
- (@GermanBluefox) Build scripts migrated to TypeScript

## 5.1.1 (2026-08-31)
- (@GermanBluefox) Many GUI fixes

## 5.0.3 (2026-08-10)
- (@GermanBluefox) A line with the aggregation "raw" is drawn again. The step or the count of the preset was sent to the history adapter for such a line as well, although the editor hides both settings for that aggregation, and the line came back empty while the others in the same chart were fine
- (@GermanBluefox) The Y-axis of a line can be scaled logarithmically, in powers of ten. Values of zero or below cannot stand on such an axis and are left out
- (@GermanBluefox) A single line can be smoothed now: "Smoothing" in its settings replaces every value by the average of the last N values of that line. The other lines of the chart keep their own values, and a gap stays a gap. Only for lines - a bar already averages over its interval
- (@GermanBluefox) A room and a function bring their own color and their own icon into the chart list, as they have them in the admin. The icon takes the place of the folder, which would only stand beside it and say nothing. A group without an icon keeps its folder, and so do the "Others" groups, which are not real enums
- (@GermanBluefox) The alpha slider of the color picker has an effect again. The dialog read the picked color out of `hex`, which is six digits and knows no alpha, so the transparency was gone before anybody could see it and the picker showed `A: 1` again the next time. A color that is not fully opaque is handed on as `rgba()` now, an opaque one keeps its short hex
- (@GermanBluefox) The label over a slider stands as high as the labels of the fields beside it
- (@GermanBluefox) The label "Fill (from 0 to 1)" is translated again. It was renamed in the code, but the translation still stood under the old name and was therefore never found
- (@GermanBluefox) The room and the function filter of the chart list follow the inherited categories now. A room is normally written onto the channel or onto the device and not onto every single state, so only looking at the state itself found nothing and put the whole list under "Others". The way up leads from a state over its channel to its device and ends there, and the nearest station that carries something wins - with all of its enums, as an object can be a member of several
- (@GermanBluefox) The title of an opened line stands on the same line as its folder and its drag handle again
- (@GermanBluefox) The Y-offset takes fractions again, and so do the color threshold, the line thickness and the shadow size. The number fields of the editor read their entry with `parseInt`, which threw everything behind the comma away, so a preset lost its fraction as soon as the field was touched. A preset that was saved in between has to get its value entered once more
- (@GermanBluefox) A scatter plot draws its points again. It shared the rule of the lines, where the points are an addition that "show points" switches on - but a scatter plot consists of nothing else, so the chart stayed empty as long as that switch was off
- (@GermanBluefox) The title and the legend can stand outside the chart now, over it or under it. Both could only be placed somewhere inside before, where they lie over the lines. The grid gives up the place they need, and if both stand on the same side the title takes the outer row
- (@GermanBluefox) The tooltip of a step chart shows the value the step really carries now. It was interpolated between the two neighbours, which is right for a line but not for a step: between two points such a line holds one value. As that value was measured, it also stays in the tooltip when "no interpolation" is switched on, so lines with unsynchronized time stamps are shown together again
- (@GermanBluefox) Bars that share a Y-axis and are drawn on each other can show the sum of the whole stack over it now. The option sits in the bar settings next to the labels, and every stack carries the unit and the decimals of the line that owns its axis
- (@GermanBluefox) A range that ends with "this month" does not jump over a month anymore. On the 31st the month was counted up first and the 1st set afterwards, so a month with only 30 days rolled over into the one after it and the chart ended a whole month too late
- (@Voodoo2man) A preset can show a range selector in the chart now. It puts a calendar icon next to the other buttons on the right edge, and the range picked there changes the shown period without touching the preset. It also drops a zoom, because a zoomed window would swallow the new range
- (@GermanBluefox) The CSV export button does not hang over the chart anymore: the grid left a place for the button on the right edge only for the image export, so the CSV icon was drawn on top of the last values
- (@GermanBluefox) Every bar hangs on the Y-axis of its own line now. All of them were drawn on the axis of the first line, so a chart with e.g. a power in kWh and a collector temperature in °C pressed one of them flat on the bottom while its own axis stayed empty. Bars are only stacked on each other if they really share an axis
- (@GermanBluefox) A free bar interval below one minute or a negative one froze the browser: the walk over the intervals never reached the end of the range. Such a value falls back to "auto" now
- (@GermanBluefox) A relative time range holds whole bars now. "7 days" with daily bars gave eight of them, the first and the last one holding only a part of their day, and "1 month" gave 32. The range is measured from the border of the last bar now, so it shows exactly as many bars as it is long. A static or a zoomed range stays the window the user picked himself
- (@GermanBluefox) A single value that is not a real number does not make the Y-axis disappear anymore. A convert formula like `100 / val` gives infinity as soon as one value is zero, and that stretched the axis so far that ECharts drew no label and no grid line at all. Such a point is a gap in the line now
- (@GermanBluefox) Fixed the server-side rendering of a JSON source whose time stamps are text: the reading used `window`, which does not exist there yet, so the source stayed empty
- (@GermanBluefox) Fixed the Y-axis of a chart that is updated: it grew with the values but never shrank again, so a JSON source that switched to smaller values kept the much too high scale and the line was pressed flat onto the bottom
- (@GermanBluefox) Fixed the X-offset of a line: the unit was read from the second and the third character, so `-12m` counted as -12 seconds instead of -12 months, and an offset like `1d` or `1h` silently became one second. Hours, days and weeks can be written out now as well
- (@GermanBluefox) An offset of whole months or years does not jump into the following month anymore: one month before the 31st of March is the 28th of February now and no longer the 3rd of March
- (@GermanBluefox) Fixed the bar charts of a JSON source: a value that lies exactly on an interval border, like a counter that is written at 00:00, lost its bar. With only one value the chart stayed empty
- (@GermanBluefox) A JSON source that is updated shows its new bars now instead of dropping everything behind the range, and a rolling window does not leave empty bars at the beginning anymore
- (@GermanBluefox) A second JSON source of a bar chart is no longer cut off at the time range of the first one
- (@GermanBluefox) Copying a preset, creating one and opening one over the address bar ask to save the unsaved changes of the current preset now, like switching to another preset already did. The question comes before the new preset is written, so a cancel leaves nothing behind
- (@GermanBluefox) The button "Save current preset and load" is only offered if a preset is open at all, it answered with "Invalid object" for a data point picked from the list
- (@GermanBluefox) Fixed an old preset counting as changed as soon as anything was touched, even after the change was taken back
- (@GermanBluefox) A line on a shared Y-axis shows the inherited unit in a disabled field now instead of hiding it, so it is visible where the unit comes from
- (@GermanBluefox) A line that shares the Y-axis of a line that does not exist gets an own axis now instead of stopping the whole chart
- (@GermanBluefox) The interval of the bars can be entered freely in minutes now, e.g. 90 for one and a half hours or 4320 for three days
- (@GermanBluefox) Fixed the first and the last label of a bar chart being cut off at the border: the place beside the grid is calculated from their width now
- (@GermanBluefox) The text of a marking with an upper and a lower limit is drawn only once now and not at both border lines
- (@GermanBluefox) Fixed the Y-axis being pulled back over the upper limit of a marking, which could push the marking out of the visible area
- (@GermanBluefox) A marking widens the Y-axis of its own line now and no longer always the first one of the chart
- (@GermanBluefox) Fixed the sorting of the data of a JSON source: the values were not ordered by time, so the legend showed the oldest value instead of the newest one
- (@GermanBluefox) Added "1 week" as interval for the bar charts. The bars start on Monday, like the ISO calendar week. "auto" takes it for a range of 60 days up to half a year, which used to give only a handful of monthly bars
- (@GermanBluefox) Added the calendar week to the list of the time formats, with and without the German prefix "KW"
- (@GermanBluefox) The bar interval of one month was still offered as "30 days" in the editor
- (@GermanBluefox) Fixed a chart with a static time range walking one day into the future with every update
- (@GermanBluefox) The header of the tooltip of a bar chart respects the X-label offset now, so it shows the same date as the axis below it
- (@GermanBluefox) The bar charts respect the color and the number of the X-ticks now, and their ticks are hidden together with the axis
- (@GermanBluefox) The bar charts can draw a shifted line on the main time range too, so a value that carries the time stamp of the following interval can be moved into the interval it belongs to
- (@GermanBluefox) Fixed the drawing of a shifted line with an offset in months or years: it is moved in the calendar now and does not wander away from the 1st of the month anymore
- (@GermanBluefox) Added the option to draw one bar per line instead of one bar per time interval, so the X-axis is a list of data points, e.g. the consumption of every device. The bars can lie horizontally too
- (@GermanBluefox) Fixed the aggregation "current value": it stopped the reading of the chart with an error, so the radar charts stayed empty since v2.0.0
- (@GermanBluefox) The Y-axis does not open a negative area anymore if the values are never negative
- (@GermanBluefox) Fixed the confusing date in the tooltip: it uses the date format of the language of the user now
- (@GermanBluefox) The server-side rendering formats the dates in the language of the system now and not always in English
- (@GermanBluefox) The zoom and the pan stop at the end of the time range now, so the user cannot scroll into the future by accident. It can be switched off per preset
- (@GermanBluefox) Added the option to draw a line without an entry in the legend, e.g. for a value that is only a background
- (@GermanBluefox) Fixed the server-side rendering: the actual value was missing in the legend
- (@GermanBluefox) The server-side rendering measures the axis labels with the canvas now instead of estimating them, so the charts are no longer too narrow
- (@GermanBluefox) Fixed the X-axis labels being cut off with a bigger font: the place for them is calculated from the font size now
- (@GermanBluefox) Added a second color for the values below a threshold, e.g. green while charging and red while discharging a battery
- (@GermanBluefox) Lines with the same name are shown as one entry in the legend and as one row in the tooltip now
- (@GermanBluefox) Added the option to draw a line with X-offset on the main time range, so it can be compared with the not shifted lines
- (@Brainbug01) Fixed the white screen when opening the legend or export dialog
- (@GermanBluefox) Fixed the bar charts: the values were shown one interval too late
- (@GermanBluefox) Fixed the bar charts: the months are counted in the calendar now and not as 30 days
- (@GermanBluefox) Fixed the bar charts: no additional empty bar is added at the end of the range anymore
- (@GermanBluefox) Fixed the `difference` processing of the bar charts: the first bar is not lost anymore
- (@GermanBluefox) The configured time format is used for the X-axis labels of the bar charts too

## 5.0.2 (2026-08-10)
- (@GermanBluefox) Show a state under every history instance that logs it and not only under the first one
- (@GermanBluefox) Fixed the line break in the X-axis labels for the time formats like `HH:MM / dd.mm.yy`

## 5.0.1 (2026-08-08)
- (@Brainbug01) Fixed server-side rendering hanging until the caller timed out (preview showed "timeout" for every preset)
- (@GermanBluefox) Aligned the GUI of the editor, the preview and the chart with the admin 8 design
- (@Brainbug01) Fixed creating a preset in a folder

## 5.0.0 (2026-08-03)
- (@GermanBluefox) Update to ECharts 6.1.0 and React 19

## 4.0.0 (2026-06-07)
- (copilot) Adapter requires node.js >= 22 now
- (ioBroker-Bot) Adapter requires js-controller >= 6.0.11 now.

## 3.1.2 (2026-05-28)
- (@GermanBluefox) Corrected the devices widget

## 3.1.1 (2026-05-27)
- (@Brainbug01) Added yAxisOffset to separate multiple Y-axes visually
- (@GermanBluefox) Added the devices widget

## 3.1.0 (2026-03-02)
- (@GermanBluefox) Trying to rebuild the canvas by the start

## 3.0.2 (2026-02-16)
- (@GermanBluefox) Calculate values in the legend
- (@GermanBluefox) Added noLoader option to the widget

## 3.0.1 (2026-02-16)
- (@GermanBluefox) Updated packages
- (@GermanBluefox) Removed support for node 18

## 2.0.10 (2025-09-01)

- (@GermanBluefox) Just improvement of the build system
- (@GermanBluefox) Optimizing read of objects

## 2.0.8 (2025-08-19)

- (@GermanBluefox) Corrected icon for admin tab

## 2.0.7 (2025-08-16)

- (@GermanBluefox) Vis-2 widgets were migrated to vite
- (@GermanBluefox) Corrected the service side rendering of echarts in node 22

## 2.0.6 (2025-02-02)

- (@GermanBluefox) Validate configuration at start
- (@GermanBluefox) Corrected zoom&pan of charts with mouse
- (@GermanBluefox) Added the possibility to change a legend background
- (@GermanBluefox) Show color of lines in legend if it is a dialog
- (@GermanBluefox) Show echarts card in on the admin intro page

## 2.0.4 (2025-01-13)

- (@GermanBluefox) Correcting locale for x-axis
- (@GermanBluefox) Correcting widget

## 2.0.3 (2025-01-08)

- (@GermanBluefox) Corrected the convert functionality

## 2.0.2 (2025-01-07)

- (@GermanBluefox) Project was completely rewritten with TypeScript
- (@GermanBluefox) Better mobile layouts added

## 1.9.5 (2024-12-20)

- (@GermanBluefox) Convert actual values with provided "convert" function too

## 1.9.2 (2024-09-10)

- (@GermanBluefox) Fixed polar and bar charts

## 1.9.0 (2024-08-06)

- (@GermanBluefox) upgraded packages
- (@GermanBluefox) removed `withStyles`

## 1.8.4 (2024-06-21)

- (foxriver76) upgraded dependencies

## 1.8.0 (2024-02-03)

- (@GermanBluefox) Added the radar (polar) chart type

## 1.7.2 (2023-11-20)

- (@GermanBluefox) Added option to hide the value in the future

## 1.7.1 (2023-11-16)

- (@GermanBluefox) Added X-Label offset
- (@GermanBluefox) Corrected icons in the object selection dialog

## 1.6.1 (2023-11-08)

- (@GermanBluefox) Added vis-2 widget

## 1.5.4 (2023-09-13)

- (@GermanBluefox) Added an option to the export dialog: select / unselect all
- (@GermanBluefox) Added the availability to show legend as dialog

## 1.5.3 (2023-09-12)

- (@GermanBluefox) Added an option to reset zoom and tilt after X seconds of idle

## 1.5.1 (2023-06-14)

- (@GermanBluefox) Error handling in JSON data was improved

## 1.5.0 (2023-05-17)

- (@GermanBluefox) Implemented raw data export

## 1.4.15 (2023-05-10)

- (@GermanBluefox) Allowed using the timestamp in seconds in JSON sources

## 1.4.14 (2023-04-20)

- (@GermanBluefox) Added support for the alternative names for JSON sources

## 1.4.13 (2023-03-14)

- (@GermanBluefox) Corrected some issues from GitHub

## 1.4.11 (2023-02-25)

- (@GermanBluefox) Booleans were improved

## 1.4.9 (2023-02-22)

- (@GermanBluefox) Allowed the disabling of texts for enums and the adding/deletion of own text values

## 1.4.7 (2023-02-22)

- (@GermanBluefox) Implemented custom texts for enums

## 1.4.6 (2023-02-16)

- (@GermanBluefox) Implemented custom texts for true and false values

## 1.4.5 (2023-02-16)

- (@GermanBluefox) Allowed copying only the web URLs in the preview
- (@GermanBluefox) Corrected boolean charts

## 1.4.3 (2023-02-15)

- (@GermanBluefox) Implemented charts preview

## 1.4.1 (2023-02-14)

- (@GermanBluefox) Corrected some issues from GitHub
- (@GermanBluefox) Implemented negative offset of X-Axis
- (@GermanBluefox) Show device names for charts

## 1.4.0 (2023-02-13)

- (@GermanBluefox) Added possibility to load the history data from JSON state.

## 1.3.4 (2023-02-08)

- (@GermanBluefox) Added a formula for the value conversion

## 1.3.3 (2023-02-08)

- (@GermanBluefox) Implemented bar chart

## 1.2.1 (2023-01-31)

- (@GermanBluefox) Changed german translation
- (@GermanBluefox) Added new positions for markings: inside, top, bottom

## 1.1.5 (2022-12-31)

- (@GermanBluefox) Refactoring and packages update done

## 1.1.3 (2022-12-01)

- (@GermanBluefox) Make all buttons smaller

## 1.1.1 (2022-08-23)

- (@GermanBluefox) Added preparations for vis2.0

## 1.1.0 (2022-07-05)

- (@GermanBluefox) Made it work with ioBroker cloud
- (@GermanBluefox) GUI migrated to mui5

## 1.0.10 (2022-06-20)

- (@GermanBluefox) Corrected the problem with `socket.io`

## 1.0.9 (2022-06-17)

- (@GermanBluefox) Added 2 weeks as a relative period

## 1.0.8 (2022-06-01)

- (@GermanBluefox) Added option `shift+mouse move` to scale Y axis

## 1.0.7 (2022-05-13)

- (@GermanBluefox) Added background to export image
- (@GermanBluefox) Added integral and percentile aggregate methods

## 1.0.5 (2022-02-16)

- (@GermanBluefox) Added "i" in tooltips by interpolated values

## 1.0.4 (2022-01-31)

- (@GermanBluefox) License changed to Apache-2.0 (because of apache/echarts)
- (@GermanBluefox) Updated some packages
- (@GermanBluefox) Added fast properties editor

## 1.0.3 (2021-07-21)

- (@GermanBluefox) Fixed server-side rendering

## 1.0.2 (2021-07-20)

- (@GermanBluefox) Fixed the communication with admin4

## 1.0.1 (2021-07-14)

- (@GermanBluefox) Fixed the "no background" option

## 1.0.0 (2021-07-02)

- (@GermanBluefox) Fixed many bugs

## 0.4.14 (2021-04-29)

- (@GermanBluefox) Fixed reorder of presets

## 0.4.13 (2021-03-27)

- (@GermanBluefox) Tried to sort the time series before displaying it

## 0.4.12 (2021-03-27)

- (@GermanBluefox) Added the support of parameters in URL

## 0.4.11 (2021-02-06)

- (@GermanBluefox) Fixed the dashed lines

## 0.4.10 (2020-12-22)

- (@GermanBluefox) Allow the hiding of lines at start and show them via legend later
- (@GermanBluefox) Use canvas renderer on touch devices to allow zoom and pan

## 0.4.9 (2020-12-21)

- (@GermanBluefox) Updated echarts to 5.0
- (@GermanBluefox) Implemented copy&paste of lines and markings
- (@GermanBluefox) Available vertical legend
- (@GermanBluefox) Allowed the hiding the interpolated values in tooltip

## 0.4.7 (2020-12-13)

- (@GermanBluefox) Updated the select ID dialog

## 0.4.6 (2020-12-12)

- (@GermanBluefox) Allowed the same names in different folders

## 0.4.5 (2020-12-11)

- (@GermanBluefox) Some sentry errors were corrected.
- (@GermanBluefox) Added the possibility to show actual values in legend.

## 0.4.4 (2020-12-07)

- (@GermanBluefox) Some sentry errors were corrected.

## 0.4.2 (2020-11-29)

- (@GermanBluefox) Corrected the error with overflow of axis.

## 0.4.1 (2020-11-29)

- (@GermanBluefox) Disconnection errors are caught now.

## 0.4.0 (2020-11-28)

- (@GermanBluefox) Added new option: no background

## 0.3.9 (2020-11-28)

- (@GermanBluefox) Corrected error with the chart.

## 0.3.8 (2020-11-27)

- (@GermanBluefox) Implemented the conversion of the flot presets into echarts.

## 0.3.7 (2020-11-17)

- (@GermanBluefox) Hide nulls in hover details

## 0.3.6 (2020-11-13)

- (@GermanBluefox) The copy of charts is implemented

## 0.3.5 (2020-11-10)

- (@GermanBluefox) Corrected SENTRY errors

## 0.3.4 (2020-11-08)

- (@GermanBluefox) Corrected server-side rendering of PNG

## 0.3.1 (2020-10-31)

- (@GermanBluefox) Added the color of export button
- (@GermanBluefox) The interpolated values are shown now
- (@GermanBluefox) Server-side rendering is implemented

## 0.2.1 (2020-10-25)

- (@GermanBluefox) GUI fixes

## 0.2.0 (2020-10-22)

- (@GermanBluefox) Implemented the grouping by the category.

## 0.1.2 (2020-10-21)

- (@GermanBluefox) Added support for multiple charts

## 0.1.1 (2020-10-21)

- (@GermanBluefox) initial release

[Older changelogs can be found there](CHANGELOG_OLD.md)

"use strict";
/**
 * Where the charts use states - the answer to the message `getStateUsages`, which admin sends to every instance with
 * `common.supportedMessages.stateUsages` (`StateUsagesRequest` / `StateUsagesAnswer` of js-controller). admin shows
 * it in the object browser (tab "Usage", markers in the tree) and warns with it before an object is deleted.
 *
 * The usages come from the presets of this instance: the objects of type `chart` below `echarts.N.`, whose folders
 * are only parts of the ID. What `ChartModel` reads of a preset (`native.data`):
 * - the lines (`l[].id`): the history of the state, or its current value in the modes donut, bar per line, radar
 *   and gauge (`instance` is the history adapter, `json` = the value of the state holds the data)
 * - the marking lines and areas (`marks[].upperValueOrId` / `lowerValueOrId`) that take their value from a state
 * - `ticks`: the X-axis takes its ticks from the history of this state (presets of flot, the editor has no field)
 *
 * A chart only reads, so every usage is `read`.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.markStateId = markStateId;
exports.collectChartUsages = collectChartUsages;
exports.patternToRegExp = patternToRegExp;
exports.filterStateUsages = filterStateUsages;
const WORDS = {
    'Chart "%s"': {
        en: 'Chart "%s"',
        de: 'Diagramm "%s"',
        ru: 'График "%s"',
        pt: 'Gráfico "%s"',
        nl: 'Grafiek "%s"',
        fr: 'Graphique "%s"',
        it: 'Grafico "%s"',
        es: 'Gráfico "%s"',
        pl: 'Wykres "%s"',
        uk: 'Графік "%s"',
        'zh-cn': '图表 "%s"',
    },
    'Line %s': {
        en: 'Line %s',
        de: 'Linie %s',
        ru: 'Линия %s',
        pt: 'Linha %s',
        nl: 'Lijn %s',
        fr: 'Ligne %s',
        it: 'Linea %s',
        es: 'Línea %s',
        pl: 'Linia %s',
        uk: 'Лінія %s',
        'zh-cn': '线条 %s',
    },
    'Marking %s': {
        en: 'Marking %s',
        de: 'Markierung %s',
        ru: 'Маркировка %s',
        pt: 'Marcação %s',
        nl: 'Markering %s',
        fr: 'Marquage %s',
        it: 'Marcatura %s',
        es: 'Marca %s',
        pl: 'Znacznik %s',
        uk: 'Маркування %s',
        'zh-cn': '标记 %s',
    },
    'Upper value': {
        en: 'Upper value',
        de: 'Oberer Wert',
        ru: 'Верхнее значение',
        pt: 'Valor superior',
        nl: 'Bovenste waarde',
        fr: 'Valeur supérieure',
        it: 'Valore superiore',
        es: 'Valor superior',
        pl: 'Górna wartość',
        uk: 'Верхнє значення',
        'zh-cn': '上限值',
    },
    'Lower value': {
        en: 'Lower value',
        de: 'Unterer Wert',
        ru: 'Нижнее значение',
        pt: 'Valor inferior',
        nl: 'Onderste waarde',
        fr: 'Valeur inférieure',
        it: 'Valore inferiore',
        es: 'Valor inferior',
        pl: 'Dolna wartość',
        uk: 'Нижнє значення',
        'zh-cn': '下限值',
    },
    'X-axis ticks': {
        en: 'X-axis ticks',
        de: 'Teilstriche der X-Achse',
        ru: 'Деления оси X',
        pt: 'Marcas do eixo X',
        nl: 'Maatstreepjes van de X-as',
        fr: "Graduations de l'axe X",
        it: "Tacche dell'asse X",
        es: 'Marcas del eje X',
        pl: 'Podziałka osi X',
        uk: 'Поділки осі X',
        'zh-cn': 'X 轴刻度',
    },
};
/**
 * Translates one of the fixed words; English if the language is unknown
 *
 * @param word the key in WORDS
 * @param lang the language
 * @param arg replaces `%s`
 */
function translate(word, lang, arg = '') {
    const text = WORDS[word][lang || 'en'] || WORDS[word].en;
    return text.replace('%s', arg);
}
/**
 * The name of an object in the language, `fallback` if it has none
 *
 * @param name `common.name`
 * @param lang the language
 * @param fallback e.g. the last part of the ID
 */
function nameOf(name, lang, fallback) {
    if (name && typeof name === 'object') {
        return name[lang] || name.en || fallback;
    }
    return typeof name === 'string' && name.trim() ? name.trim() : fallback;
}
/**
 * The state ID of a stored line, null if the line has none (`ChartModel` reads only lines with an ID)
 *
 * @param value `id` of the line
 */
function lineStateId(value) {
    return typeof value === 'string' && value.trim() ? value.trim() : null;
}
/**
 * The state ID in the value of a marking, null for a number. Like `ChartModel.readMarkings`: a text with a dot that
 * is no number is an ID (`20.5` is a value, `hm-rpc.0.ABC.TEMPERATURE` an ID).
 *
 * @param value `upperValueOrId` or `lowerValueOrId`
 */
function markStateId(value) {
    if (typeof value !== 'string') {
        return null;
    }
    const text = value.trim();
    return text.includes('.') && Number.isNaN(Number(text)) ? text : null;
}
/**
 * Collects the usages of all presets of this instance: one entry per ID and place (line, marking value, ticks).
 *
 * @param options the presets, the folders, the namespace and the language
 */
function collectChartUsages(options) {
    const { namespace } = options;
    const lang = options.lang || 'en';
    const tab = options.tab || 'tab-echarts';
    const prefix = `${namespace}.`;
    const folderNames = new Map();
    for (const folder of options.folders || []) {
        if (folder?._id) {
            folderNames.set(folder._id, folder.common?.name);
        }
    }
    const result = [];
    const seen = new Set();
    for (const obj of options.presets || []) {
        // only the presets of this instance, as stored by the editor
        if (!obj?._id?.startsWith(prefix) || obj.type !== 'chart') {
            continue;
        }
        const data = obj.native?.data;
        if (!data || typeof data !== 'object') {
            continue;
        }
        // echarts.0.<folder>.<folder>.<name>: a folder is a part of the ID, or a folder object with a name
        const parts = obj._id.slice(prefix.length).split('.');
        const folders = parts
            .slice(0, -1)
            .map((part, i) => nameOf(folderNames.get(`${prefix}${parts.slice(0, i + 1).join('.')}`), lang, part));
        const presetWhere = [
            ...folders,
            translate('Chart "%s"', lang, nameOf(obj.common?.name, lang, parts[parts.length - 1])),
        ];
        const link = `#${tab}/${encodeURIComponent(obj._id)}`;
        const add = (id, where) => {
            const full = [...presetWhere, ...where];
            // one entry per ID and place: a chart only reads, so there is nothing to merge
            const key = JSON.stringify([obj._id, id, full]);
            if (!seen.has(key)) {
                seen.add(key);
                result.push({ id, access: ['read'], where: full, objectId: obj._id, link });
            }
        };
        // like normalizeConfig of ChartModel: `lines` of an older version wins over `l`
        const lines = Array.isArray(data.lines) ? data.lines : Array.isArray(data.l) ? data.l : [];
        lines.forEach((line, index) => {
            const id = line ? lineStateId(line.id) : null;
            if (id) {
                const name = typeof line.name === 'string' ? line.name.trim() : '';
                add(id, [translate('Line %s', lang, name ? `"${name}"` : String(index + 1))]);
            }
        });
        // the markings of an older version are in `m`: v = upper value, vl = lower value, d = text
        const marks = Array.isArray(data.m)
            ? data.m.map(mark => mark && { upperValueOrId: mark.v, lowerValueOrId: mark.vl, text: mark.d })
            : Array.isArray(data.marks)
                ? data.marks
                : [];
        marks.forEach((mark, index) => {
            if (!mark) {
                return;
            }
            const text = typeof mark.text === 'string' ? mark.text.trim() : '';
            const markWhere = translate('Marking %s', lang, text ? `"${text}"` : String(index + 1));
            const upper = markStateId(mark.upperValueOrId);
            if (upper) {
                add(upper, [markWhere, translate('Upper value', lang)]);
            }
            const lower = markStateId(mark.lowerValueOrId);
            if (lower) {
                add(lower, [markWhere, translate('Lower value', lang)]);
            }
        });
        const ticks = lineStateId(data.ticks);
        if (ticks) {
            add(ticks, [translate('X-axis ticks', lang)]);
        }
    }
    return result;
}
/**
 * Converts a pattern (`*` or `/regex/flags`) into a regular expression; null if it is broken.
 *
 * @param pattern the pattern
 */
function patternToRegExp(pattern) {
    try {
        const m = pattern.match(/^\/(.+)\/([a-z]*)$/);
        if (m) {
            return new RegExp(m[1], m[2].replace(/[gy]/g, ''));
        }
        return new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
    }
    catch {
        return null;
    }
}
/**
 * Keeps only the usages of the requested IDs, including the patterns that match one of them
 *
 * @param usages the usages
 * @param ids the requested IDs; empty or missing: all
 */
function filterStateUsages(usages, ids) {
    if (!ids?.length) {
        return usages;
    }
    const wanted = new Set(ids);
    const regExps = new Map();
    return usages.filter(usage => {
        if (!usage.pattern) {
            return wanted.has(usage.id);
        }
        let re = regExps.get(usage.id);
        if (re === undefined) {
            re = patternToRegExp(usage.id);
            regExps.set(usage.id, re);
        }
        return !!re && ids.some(id => re.test(id));
    });
}
//# sourceMappingURL=stateUsages.js.map
//単位の設定画面用: 選択肢の定義と、サンプル値の表示変換
//値はBEのenum名そのまま(DBのVarchar列に保存される)、変換は正規単位→表示単位

type Fmt = (canonical: number) => string;

type LadderUnit = {
	key: string;
	label: string;
	full?: string;
	factor: number; //この単位1つが正規単位いくつ分か
};

export type UnitOption = {
	value: string;
	label: string;
};

export type UnitSelectDef = {
	column: string;
	name: string;
	sample: number; //正規単位でのサンプル値
	default_value: string;
	options: UnitOption[];
	format: Record<string, Fmt>;
};

function num(x: number): string {
	const r = Math.round(x * 100) / 100;
	return r.toLocaleString("ja-JP", { maximumFractionDigits: 2 });
}

function fixed(unit: LadderUnit): Fmt {
	return function(canonical: number) {
		return num(canonical / unit.factor) + " " + unit.label;
	};
}

//_all: 体系の単位を大きい順に全部使って表す(例: 1km234m56cm7mm)
function compound(ladder: LadderUnit[]): Fmt {
	return function(canonical: number) {
		const sorted = [...ladder].sort(function(a, b) { return b.factor - a.factor; });
		let remaining = canonical;
		let result = "";
		for (let i = 0; i < sorted.length; i++) {
			const unit = sorted[i];
			if (i == sorted.length - 1) {
				//最小単位は余りをそのまま出す
				if (Math.round(remaining / unit.factor * 100) / 100 != 0 || result == "") {
					result += num(remaining / unit.factor) + unit.label;
				}
			} else {
				const count = Math.floor(remaining / unit.factor + 1e-9);
				if (count > 0) {
					result += count.toLocaleString("ja-JP") + unit.label;
					remaining -= count * unit.factor;
				}
			}
		}
		return result;
	};
}

//_auto: 1以上になる一番大きい単位を1つだけ使う(例: 1.23 km)
function auto_scale(ladder: LadderUnit[]): Fmt {
	return function(canonical: number) {
		const sorted = [...ladder].sort(function(a, b) { return b.factor - a.factor; });
		for (const unit of sorted) {
			if (canonical / unit.factor >= 1) {
				return num(canonical / unit.factor) + " " + unit.label;
			}
		}
		//一番小さい単位でも1未満なら最小単位で出す
		const smallest = sorted[sorted.length - 1];
		return num(canonical / smallest.factor) + " " + smallest.label;
	};
}

//体系1つ分の選択肢と変換表を作る(個別単位 + _all + _auto)
function build_group(prefix: string, group_name: string, ladder: LadderUnit[], options: UnitOption[], format: Record<string, Fmt>, all_ladder?: LadderUnit[]) {
	for (const unit of ladder) {
		const value = prefix + "_" + unit.key;
		options.push({ value: value, label: group_name + " (" + unit.label + ")" });
		format[value] = fixed(unit);
	}
	const all_value = prefix + "_all";
	options.push({ value: all_value, label: group_name + " (全部)" });
	format[all_value] = compound(all_ladder ?? ladder);
	const auto_value = prefix + "_auto";
	options.push({ value: auto_value, label: group_name + " (自動)" });
	format[auto_value] = auto_scale(all_ladder ?? ladder);
}

function make_def(column: string, name: string, sample: number, default_value: string, build: (options: UnitOption[], format: Record<string, Fmt>) => void): UnitSelectDef {
	const options: UnitOption[] = [];
	const format: Record<string, Fmt> = {};
	build(options, format);
	return { column: column, name: name, sample: sample, default_value: default_value, options: options, format: format };
}

//長さ (正規: mm)
const length_metric: LadderUnit[] = [
	{ key: "mm", label: "mm", full: "millimeter", factor: 1 },
	{ key: "cm", label: "cm", full: "centimeter", factor: 10 },
	{ key: "m", label: "m", full: "meter", factor: 1000 },
	{ key: "km", label: "km", full: "kilometer", factor: 1000000 }
];
const length_metric_jp: LadderUnit[] = [
	{ key: "mm", label: "粍", factor: 1 },
	{ key: "cm", label: "糎", factor: 10 },
	{ key: "m", label: "米", factor: 1000 },
	{ key: "km", label: "粁", factor: 1000000 }
];
const shaku_in_mm = 10000 / 33;
const length_kane: LadderUnit[] = [
	{ key: "mou", label: "毛", factor: shaku_in_mm / 10000 },
	{ key: "lin", label: "厘", factor: shaku_in_mm / 1000 },
	{ key: "bu", label: "分", factor: shaku_in_mm / 100 },
	{ key: "sun", label: "寸", factor: shaku_in_mm / 10 },
	{ key: "shaku", label: "尺", factor: shaku_in_mm },
	{ key: "ken", label: "間", factor: shaku_in_mm * 6 },
	{ key: "zhou", label: "丈", factor: shaku_in_mm * 10 },
	{ key: "chou", label: "町", factor: shaku_in_mm * 360 },
	{ key: "li", label: "里", factor: shaku_in_mm * 12960 }
];
const length_kuzhila: LadderUnit[] = length_kane.map(function(u) {
	return { key: u.key, label: u.label, factor: u.factor * 1.25 };
});
const length_yarpoun: LadderUnit[] = [
	{ key: "mil", label: "mil", factor: 0.0254 },
	{ key: "in", label: "in", factor: 25.4 },
	{ key: "ft", label: "ft", factor: 304.8 },
	{ key: "yd", label: "yd", factor: 914.4 },
	{ key: "ch", label: "ch", factor: 20116.8 },
	{ key: "hn", label: "fur", factor: 201168 },
	{ key: "mi", label: "mi", factor: 1609344 }
];

//重さ (正規: g)
const mass_metric: LadderUnit[] = [
	{ key: "mg", label: "mg", full: "milligram", factor: 0.001 },
	{ key: "g", label: "g", full: "gram", factor: 1 },
	{ key: "kg", label: "kg", full: "kilogram", factor: 1000 },
	{ key: "t", label: "t", full: "ton", factor: 1000000 }
];
const mass_metric_jp: LadderUnit[] = [
	{ key: "mg", label: "瓱", factor: 0.001 },
	{ key: "g", label: "瓦", factor: 1 },
	{ key: "kg", label: "瓩", factor: 1000 },
	{ key: "t", label: "瓲", factor: 1000000 }
];
const mass_shakkan: LadderUnit[] = [
	{ key: "mou", label: "毛", factor: 0.00375 },
	{ key: "lin", label: "厘", factor: 0.0375 },
	{ key: "fun", label: "分", factor: 0.375 },
	{ key: "monme", label: "匁", factor: 3.75 },
	{ key: "kin", label: "斤", factor: 600 },
	{ key: "kan", label: "貫", factor: 3750 }
];
const mass_yarpoun_common: LadderUnit[] = [
	{ key: "gr", label: "gr", factor: 0.06479891 },
	{ key: "dr", label: "dr", factor: 1.7718451953125 },
	{ key: "oz", label: "oz", factor: 28.349523125 },
	{ key: "ozt", label: "ozt", factor: 31.1034768 },
	{ key: "lb", label: "lb", factor: 453.59237 }
];
const mass_yarpoun_usa: LadderUnit[] = mass_yarpoun_common.concat([
	{ key: "cwt", label: "cwt", factor: 45359.237 },
	{ key: "ton", label: "ton", factor: 907184.74 }
]);
const mass_yarpoun_uk: LadderUnit[] = mass_yarpoun_common.concat([
	{ key: "st", label: "st", factor: 6350.29318 },
	{ key: "cwt", label: "cwt", factor: 50802.34544 },
	{ key: "ton", label: "ton", factor: 1016046.9088 }
]);

//速度・風速 (正規: cm/s)
const speed_metric: LadderUnit[] = [
	{ key: "ms", label: "m/s", factor: 100 },
	{ key: "kmh", label: "km/h", factor: 250 / 9 }
];
const mph_unit: LadderUnit = { key: "mph", label: "mph", factor: 44.704 };
const knot_unit: LadderUnit = { key: "knot", label: "kn", factor: 51.4444 };

//面積 (正規: cm^2)
const tsubo_in_cm2 = 4000000 / 121;
const area_metric: LadderUnit[] = [
	{ key: "cm2", label: "cm²", full: "square centimeter", factor: 1 },
	{ key: "m2", label: "m²", full: "square meter", factor: 10000 },
	{ key: "a", label: "a", full: "are", factor: 1000000 },
	{ key: "ha", label: "ha", full: "hectare", factor: 100000000 },
	{ key: "km2", label: "km²", full: "square kilometer", factor: 10000000000 }
];
const area_shakkan: LadderUnit[] = [
	{ key: "shaku", label: "勺", factor: tsubo_in_cm2 / 100 },
	{ key: "gou", label: "合", factor: tsubo_in_cm2 / 10 },
	{ key: "tsubo", label: "坪", factor: tsubo_in_cm2 },
	{ key: "se", label: "畝", factor: tsubo_in_cm2 * 30 },
	{ key: "tan", label: "反", factor: tsubo_in_cm2 * 300 },
	{ key: "chou", label: "町", factor: tsubo_in_cm2 * 3000 }
];
const area_yarpoun: LadderUnit[] = [
	{ key: "sqin", label: "in²", factor: 6.4516 },
	{ key: "sqft", label: "ft²", factor: 929.0304 },
	{ key: "sqyd", label: "yd²", factor: 8361.2736 },
	{ key: "acre", label: "acre", factor: 40468564.224 },
	{ key: "sqmi", label: "mi²", factor: 25899881103.36 }
];

//体積 (正規: mL)
const shou_in_ml = 1803.906837;
const volume_metric: LadderUnit[] = [
	{ key: "ml", label: "mL", factor: 1 },
	{ key: "l", label: "L", factor: 1000 },
	{ key: "kl", label: "kL", factor: 1000000 },
	{ key: "m3", label: "m³", factor: 1000000 }
];
const volume_shakkan: LadderUnit[] = [
	{ key: "shaku", label: "勺", factor: shou_in_ml / 100 },
	{ key: "gou", label: "合", factor: shou_in_ml / 10 },
	{ key: "shou", label: "升", factor: shou_in_ml },
	{ key: "to", label: "斗", factor: shou_in_ml * 10 },
	{ key: "koku", label: "石", factor: shou_in_ml * 100 }
];
const volume_yarpoun_usa: LadderUnit[] = [
	{ key: "floz", label: "fl oz", factor: 29.5735295625 },
	{ key: "pt", label: "pt", factor: 473.176473 },
	{ key: "qt", label: "qt", factor: 946.352946 },
	{ key: "gal", label: "gal", factor: 3785.411784 },
	{ key: "bbl", label: "bbl", factor: 158987.294928 }
];
const volume_yarpoun_uk: LadderUnit[] = [
	{ key: "floz", label: "fl oz", factor: 28.4130625 },
	{ key: "pt", label: "pt", factor: 568.26125 },
	{ key: "qt", label: "qt", factor: 1136.5225 },
	{ key: "gal", label: "gal", factor: 4546.09 }
];

//気圧 (正規: Pa)
const pressure_metric: LadderUnit[] = [
	{ key: "pa", label: "Pa", factor: 1 },
	{ key: "hpa", label: "hPa", factor: 100 },
	{ key: "kpa", label: "kPa", factor: 1000 },
	{ key: "mpa", label: "MPa", factor: 1000000 },
	{ key: "bar", label: "bar", factor: 100000 },
	{ key: "mbar", label: "mbar", factor: 100 },
	{ key: "mmhg", label: "mmHg", factor: 133.322387415 },
	{ key: "atm", label: "atm", factor: 101325 }
];

//データサイズ (正規: byte)
const data_si: LadderUnit[] = [
	{ key: "b", label: "B", factor: 1 },
	{ key: "kb", label: "KB", factor: 1000 },
	{ key: "mb", label: "MB", factor: 1000000 },
	{ key: "gb", label: "GB", factor: 1000000000 },
	{ key: "tb", label: "TB", factor: 1000000000000 },
	{ key: "pb", label: "PB", factor: 1000000000000000 },
	{ key: "eb", label: "EB", factor: 1000000000000000000 }
];
const data_iec: LadderUnit[] = [
	{ key: "b", label: "B", factor: 1 },
	{ key: "kib", label: "KiB", factor: 1024 },
	{ key: "mib", label: "MiB", factor: 1048576 },
	{ key: "gib", label: "GiB", factor: 1073741824 },
	{ key: "tib", label: "TiB", factor: 1099511627776 },
	{ key: "pib", label: "PiB", factor: 1125899906842624 },
	{ key: "eib", label: "EiB", factor: 1152921504606846976 }
];

const beaufort_border = [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7];

export const unit_select_list: UnitSelectDef[] = [
	make_def("LENGTH", "長さ", 1234567, "metric_latin_all", function(options, format) {
		build_group("metric_latin", "メートル法", length_metric, options, format);
		build_group("metric_jp", "メートル法・漢字", length_metric_jp, options, format);
		build_group("shakkan_kane", "尺貫法・曲尺", length_kane, options, format);
		build_group("shakkan_kuzhila", "尺貫法・鯨尺", length_kuzhila, options, format);
		build_group("yarpoun_usa", "ヤーポン・米", length_yarpoun, options, format);
		build_group("yarpoun_uk", "ヤーポン・英", length_yarpoun, options, format);
	}),
	make_def("MASS", "重さ", 54321, "metric_latin_all", function(options, format) {
		build_group("metric_latin", "メートル法", mass_metric, options, format);
		build_group("metric_jp", "メートル法・漢字", mass_metric_jp, options, format);
		build_group("shakkan", "尺貫法", mass_shakkan, options, format);
		build_group("yarpoun_usa", "ヤーポン・米", mass_yarpoun_usa, options, format);
		build_group("yarpoun_uk", "ヤーポン・英", mass_yarpoun_uk, options, format);
	}),
	make_def("TEMP", "温度", 29815, "celsius", function(options, format) {
		options.push({ value: "celsius", label: "摂氏 (°C)" });
		format["celsius"] = function(ck) { return num(ck / 100 - 273.15) + " °C"; };
		options.push({ value: "fahrenheit", label: "華氏 (°F)" });
		format["fahrenheit"] = function(ck) { return num((ck / 100 - 273.15) * 9 / 5 + 32) + " °F"; };
		options.push({ value: "kelvin", label: "ケルビン (K)" });
		format["kelvin"] = function(ck) { return num(ck / 100) + " K"; };
		options.push({ value: "rankine", label: "ランキン (°R)" });
		format["rankine"] = function(ck) { return num(ck / 100 * 9 / 5) + " °R"; };
	}),
	make_def("SPEED", "速度", 1234, "metric_latin_all", function(options, format) {
		build_group("metric_latin", "メートル法", speed_metric, options, format);
		options.push({ value: "yarpoun_mph", label: "ヤーポン (mph)" });
		format["yarpoun_mph"] = fixed(mph_unit);
		options.push({ value: "knot", label: "ノット (kn)" });
		format["knot"] = fixed(knot_unit);
	}),
	make_def("AREA", "面積", 330580, "metric_latin_all", function(options, format) {
		build_group("metric_latin", "メートル法", area_metric, options, format);
		build_group("shakkan", "尺貫法", area_shakkan, options, format);
		build_group("yarpoun_usa", "ヤーポン・米", area_yarpoun, options, format);
		build_group("yarpoun_uk", "ヤーポン・英", area_yarpoun, options, format);
	}),
	make_def("VOLUME", "体積", 12345, "metric_latin_all", function(options, format) {
		//_allではkLと同値のm³を除く(両方出すと二重になるため)
		build_group("metric_latin", "メートル法", volume_metric, options, format, volume_metric.filter(function(u) { return u.key != "m3"; }));
		build_group("shakkan", "尺貫法", volume_shakkan, options, format);
		build_group("yarpoun_usa", "ヤーポン・米", volume_yarpoun_usa, options, format);
		build_group("yarpoun_uk", "ヤーポン・英", volume_yarpoun_uk, options, format);
	}),
	make_def("PRESSURE", "気圧", 101325, "metric_latin_all", function(options, format) {
		build_group("metric_latin", "メートル法", pressure_metric, options, format);
		options.push({ value: "yarpoun_psi", label: "ヤーポン (psi)" });
		format["yarpoun_psi"] = fixed({ key: "psi", label: "psi", factor: 6894.757293168 });
		options.push({ value: "yarpoun_inhg", label: "ヤーポン (inHg)" });
		format["yarpoun_inhg"] = fixed({ key: "inhg", label: "inHg", factor: 3386.389 });
	}),
	make_def("WIND_SPEED", "風速", 1234, "metric_latin_all", function(options, format) {
		build_group("metric_latin", "メートル法", speed_metric, options, format);
		options.push({ value: "yarpoun_mph", label: "ヤーポン (mph)" });
		format["yarpoun_mph"] = fixed(mph_unit);
		options.push({ value: "knot", label: "ノット (kn)" });
		format["knot"] = fixed(knot_unit);
		options.push({ value: "beaufort", label: "ビューフォート階級" });
		format["beaufort"] = function(cms) {
			const ms = cms / 100;
			let b = 0;
			for (const border of beaufort_border) {
				if (ms >= border) {
					b++;
				}
			}
			return "風力" + b;
		};
	}),
	make_def("DATASIZE", "データサイズ", 123456789, "si_all", function(options, format) {
		build_group("si", "10進接頭辞", data_si, options, format);
		build_group("iec", "2進接頭辞", data_iec, options, format);
	})
];

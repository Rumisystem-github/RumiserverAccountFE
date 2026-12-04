//フォーマット設定画面用: 選択肢の定義とサンプル表示
//値はBEのenum名そのまま(DBのVarchar列に保存される)
//groupでFIELDSETのグループ分けをする

import type { UnitOption } from "./unit";
import { ruby_html } from "./ruby";

export type FormatSelectDef = {
	group: string;
	column: string;
	name: string;
	default_value: string;
	options: UnitOption[];
	format: Record<string, () => string>;
};

function make_def(group: string, column: string, name: string, default_value: string, entries: [string, string, string][]): FormatSelectDef {
	const options: UnitOption[] = [];
	const format: Record<string, () => string> = {};
	for (const [value, label, preview] of entries) {
		options.push({ value: value, label: label });
		format[value] = function() { return preview; };
	}
	return { group: group, column: column, name: name, default_value: default_value, options: options, format: format };
}

//日付の表示例は、起算日の設定と組み合わせて組み立てる
const era_label: Record<string, string> = {
	seireki: "2026年",
	seireki_birth: "2026年",
	kouki: "皇紀2686年",
	juche: "主体115年",
	wareki: "令和8年",
	thai: "2569年",
	minguo: "民国115年",
	dangi: "檀紀4359年",
	saka: "1948年",
	vikram: "2083年",
	hijri: "1448年",
	persian: "1405年",
	hebrew: "5787年",
	ethiopian: "2019年",
	french: "235年",
	unix: ""
};

const era_year: Record<string, string> = {
	seireki: "2026",
	seireki_birth: "2026",
	kouki: "2686",
	juche: "115",
	wareki: "8",
	thai: "2569",
	minguo: "115",
	dangi: "4359",
	saka: "1948",
	vikram: "2083",
	hijri: "1448",
	persian: "1405",
	hebrew: "5787",
	ethiopian: "2019",
	french: "235",
	unix: ""
};

//日付形式×起算日×月での表示例(サンプルの日付は3月5日)
export function date_preview(date_value: string, epoch_value: string, month_value: string): string {
	if (epoch_value == "unix") {
		return "1796036400";
	}
	const year = era_year[epoch_value];
	if (date_value == "american") {
		if (month_value == "english") return "March 5, " + year;
		if (month_value == "japanese") return "弥生 5, " + year;
		return "03/05/" + year;
	}
	if (date_value == "greek") {
		if (month_value == "english") return "5 March " + year;
		if (month_value == "japanese") return "5 弥生 " + year;
		return "05/03/" + year;
	}
	//漢字系: 月は数字・和風月名・英語のどれでも組み合わせる
	let month_part: string;
	if (month_value == "japanese") month_part = "弥生";
	else if (month_value == "english") month_part = "March";
	else month_part = date_value == "kanji_zero" ? "03月" : "3月";
	const day_part = date_value == "kanji_zero" ? "05日" : "5日";
	return era_label[epoch_value] + month_part + day_part;
}

export const format_select_list: FormatSelectDef[] = [
	//数値
	make_def("数値", "NUMBER", "数値記法", "comma_4", [
		["comma_3", "3桁コンマ区切り", "1,560,000"],
		["comma_4", "4桁コンマ区切り", "156,0000"],
		["kanji", "漢字桁", "156万"],
		["kanji_full", "漢数字", "百五十六万"],
		["english", "英語桁", "1.56M"]
	]),
	make_def("数値", "DECIMAL", "小数点・区切り", "us", [
		["us", "英米式", "1,234.56"],
		["eu", "欧州式", "1.234,56"],
		["fr", "フランス式", "1 234,56"]
	]),
	make_def("数値", "WIDTH", "数字の幅", "half", [
		["half", "半角", "123"],
		["full", "全角", "１２３"]
	]),
	make_def("数値", "MINUS", "マイナス表記", "sign", [
		["sign", "-記号", "-123"],
		["triangle_white", "△", "△123"],
		["triangle_black", "▲", "▲123"]
	]),
	make_def("数値", "PERCENT", "割合", "percent", [
		["percent", "%", "85%"],
		["permille", "‰", "850‰"],
		["decimal", "小数", "0.85"]
	]),

	//日付
	make_def("日付", "EPOCH", "起算日", "seireki", [
		["seireki", "西暦・割礼式", "2026年"],
		["seireki_birth", "西暦・生誕式", "2026年"],
		["kouki", "皇紀", "2686年"],
		["juche", "主体暦", "115年"],
		["wareki", "和暦", "令和8年"],
		["thai", "タイ太陽暦", "2569年"],
		["minguo", "民国暦", "115年"],
		["dangi", "檀君紀元", "4359年"],
		["saka", "塞迦暦", "1948年"],
		["vikram", "ビクラム暦", "2083年"],
		["hijri", "ヒジュラ暦", "1448年"],
		["persian", "ペルシャ暦", "1405年"],
		["hebrew", "ユダヤ暦", "5787年"],
		["ethiopian", "エチオピア暦", "2019年"],
		["french", "フランス革命暦", "235年"],
		["unix", "UNIX時間", "1796036400"]
	]),
	make_def("日付", "DATE", "日付", "kanji", [
		["kanji_zero", "00年00月00日", "2026年03月05日"],
		["kanji", "0年0月0日", "2026年3月5日"],
		["american", "アメリカ式", "03/05/2026"],
		["greek", "ギリシャ式", "05/03/2026"]
	]),
	make_def("日付", "MONTH", "月", "number", [
		["number", "数字", "3月"],
		["japanese", "和風月名", "弥生"],
		["english", "英語", "March"]
	]),
	make_def("日付", "WEEKDAY", "曜日", "kanji", [
		["kanji_long", "月曜日", "月曜日"],
		["kanji", "月", "月"],
		["english_long", "Monday", "Monday"],
		["english", "Mon", "Mon"],
		["none", "なし", "(表示なし)"]
	]),
	make_def("日付", "WEEK_START", "週の始まり", "sunday", [
		["sunday", "日曜始まり", "日 月 火 水 木 金 土"],
		["monday", "月曜始まり", "月 火 水 木 金 土 日"]
	]),
	make_def("日付", "FISCAL", "年度開始", "apr", [
		["jan", "1月開始", "2027年度"],
		["apr", "4月開始", "2026年度"],
		["sep", "9月開始", "2026年度"]
	]),
	make_def("日付", "ROKUYOU", "六曜・干支", "hide", [
		["show", "表示する", "大安"],
		["hide", "表示しない", "(表示なし)"]
	]),
	make_def("日付", "KYUUREKI", "旧暦", "hide", [
		["show", "表示する", "旧暦10月12日"],
		["hide", "表示しない", "(表示なし)"]
	]),

	//時刻
	make_def("時刻", "TIME_AMPM", "時刻体系", "jp_12", [
		["jp_12", "日本式 12時間", "午後6時30分"],
		["jp_24", "日本式 24時間", "18時30分"],
		["en_12", "英語式 12時間", "6:30 PM"],
		["en_24", "英語式 24時間", "18:30"]
	]),
	make_def("時刻", "NIGHT", "深夜表記", "normal", [
		["normal", "通常", "午前1時30分"],
		["over", "25時表記", "25時30分"]
	]),
	make_def("時刻", "TIME", "時刻形式", "kanji", [
		["kanji_zero", "00時00分00秒", "18時05分03秒"],
		["kanji", "0時0分0秒", "18時5分3秒"],
		["colon_zero", "00:00.00", "18:05.03"],
		["colon", "0:0.0", "18:5.3"],
		["american", "アメリカ式", "6:05:03 PM"]
	]),

	//その他
	make_def("その他", "RUBY", "ルビ表示", "show", [
		["show", "表示する", ruby_html("漢字", "かんじ", "show")],
		["hide", "表示しない", ruby_html("漢字", "かんじ", "hide")]
	]),
	make_def("その他", "COORDINATE", "座標", "dms", [
		["dms", "度分秒", "33°50'30\""],
		["decimal", "10進度", "33.8416"]
	])
];

//フォーマット設定画面用: 選択肢の定義とサンプル表示
//値はBEのenum名そのまま(DBのVarchar列に保存される)

import type { UnitOption } from "./unit";
import { ruby_html } from "./ruby";

export type FormatSelectDef = {
	column: string;
	name: string;
	default_value: string;
	options: UnitOption[];
	format: Record<string, () => string>;
};

function make_def(column: string, name: string, default_value: string, entries: [string, string, string][]): FormatSelectDef {
	const options: UnitOption[] = [];
	const format: Record<string, () => string> = {};
	for (const [value, label, preview] of entries) {
		options.push({ value: value, label: label });
		format[value] = function() { return preview; };
	}
	return { column: column, name: name, default_value: default_value, options: options, format: format };
}

export const format_select_list: FormatSelectDef[] = [
	make_def("NUMBER", "数値記法", "comma_4", [
		["comma_3", "3桁コンマ区切り", "1,560,000"],
		["comma_4", "4桁コンマ区切り", "156,0000"],
		["kanji", "漢字桁", "156万"],
		["kanji_full", "漢数字", "百五十六万"],
		["english", "英語桁", "1.56M"]
	]),
	make_def("EPOCH", "起算日", "seireki", [
		["seireki", "西暦・割礼式", "2026年"],
		["seireki_birth", "西暦・生誕式", "2026年"],
		["kouki", "皇紀", "2686年"],
		["juche", "主体暦", "115年"],
		["wareki", "和暦", "令和8年"]
	]),
	make_def("DATE", "日付", "kanji", [
		["kanji_zero", "00年00月00日", "2026年03月05日"],
		["kanji", "0年0月0日", "2026年3月5日"],
		["american", "アメリカ式", "03/05/2026"],
		["greek", "ギリシャ式", "05/03/2026"]
	]),
	make_def("MONTH", "月", "number", [
		["number", "数字", "3月"],
		["japanese", "和風月名", "弥生"],
		["english", "英語", "March"]
	]),
	make_def("TIME_AMPM", "時刻の体系", "jp_12", [
		["jp_12", "日本式 12時間", "午後6時30分"],
		["jp_24", "日本式 24時間", "18時30分"],
		["en_12", "英語式 12時間", "6:30 PM"],
		["en_24", "英語式 24時間", "18:30"]
	]),
	make_def("TIME", "時刻の形式", "kanji", [
		["kanji_zero", "00時00分00秒", "18時05分03秒"],
		["kanji", "0時0分0秒", "18時5分3秒"],
		["colon_zero", "00:00.00", "18:05.03"],
		["colon", "0:0.0", "18:5.3"],
		["american", "アメリカ式", "6:05:03 PM"]
	]),
	make_def("WEEKDAY", "曜日", "kanji", [
		["kanji_long", "月曜日", "月曜日"],
		["kanji", "月", "月"],
		["english_long", "Monday", "Monday"],
		["english", "Mon", "Mon"],
		["none", "なし", "(表示なし)"]
	]),
	make_def("WEEK_START", "週の始まり", "sunday", [
		["sunday", "日曜始まり", "日 月 火 水 木 金 土"],
		["monday", "月曜始まり", "月 火 水 木 金 土 日"]
	]),
	make_def("RUBY", "ルビ表示", "show", [
		["show", "表示する", ruby_html("漢字", "かんじ", "show")],
		["hide", "表示しない", ruby_html("漢字", "かんじ", "hide")]
	]),
	make_def("NIGHT", "深夜表記", "normal", [
		["normal", "通常", "午前1時30分"],
		["over", "25時表記", "25時30分"]
	]),
	make_def("ERA", "元号表記", "long_name", [
		["long_name", "令和8年", "令和8年"],
		["short_name", "R8", "R8"]
	]),
	make_def("ROKUYOU", "六曜・干支", "hide", [
		["show", "表示する", "大安"],
		["hide", "表示しない", "(表示なし)"]
	]),
	make_def("KYUUREKI", "旧暦", "hide", [
		["show", "表示する", "旧暦10月12日"],
		["hide", "表示しない", "(表示なし)"]
	]),
	make_def("DECIMAL", "小数点・区切り", "us", [
		["us", "英米式", "1,234.56"],
		["eu", "欧州式", "1.234,56"],
		["fr", "フランス式", "1 234,56"]
	]),
	make_def("WIDTH", "数字の幅", "half", [
		["half", "半角", "123"],
		["full", "全角", "１２３"]
	]),
	make_def("MINUS", "マイナス表記", "sign", [
		["sign", "-記号", "-123"],
		["triangle_white", "△", "△123"],
		["triangle_black", "▲", "▲123"]
	]),
	make_def("FISCAL", "年度開始", "apr", [
		["jan", "1月開始", "2027年度"],
		["apr", "4月開始", "2026年度"],
		["sep", "9月開始", "2026年度"]
	]),
	make_def("COORDINATE", "座標", "dms", [
		["dms", "度分秒", "33°50'30\""],
		["decimal", "10進度", "33.8416"]
	]),
	make_def("PERCENT", "割合", "percent", [
		["percent", "%", "85%"],
		["permille", "‰", "850‰"],
		["decimal", "小数", "0.85"]
	])
];

import { show_dialog } from "webdialog";
import { get_user, init } from "./main";
import { api_get, api_patch_xml } from "./Tool/api";
import { unit_select_list } from "./Tool/unit";
import { format_select_list } from "./Tool/format";
import type { StandardAPIResult } from "./Type/api_type";
let mel = {
	step_welcome: document.getElementById("STEP_WELCOME")! as HTMLDivElement,
	step_profile: document.getElementById("STEP_PROFILE")! as HTMLDivElement,
	step_unit: document.getElementById("STEP_UNIT")! as HTMLDivElement,
	step_format: document.getElementById("STEP_FORMAT")! as HTMLDivElement,
	welcome_next: document.getElementById("WELCOME_NEXT")! as HTMLButtonElement,
	user_icon: document.getElementById("USER_ICON")! as HTMLImageElement,
	user_header: document.getElementById("USER_HEADER")! as HTMLImageElement,
	user_name: document.getElementById("USER_NAME")! as HTMLInputElement,
	icon_change: document.getElementById("ICON_CHANGE")! as HTMLButtonElement,
	header_change: document.getElementById("HEADER_CHANGE")! as HTMLButtonElement,
	profile_next: document.getElementById("PROFILE_NEXT")! as HTMLButtonElement,
	unit_list: document.getElementById("UNIT_LIST")! as HTMLDivElement,
	unit_back: document.getElementById("UNIT_BACK")! as HTMLButtonElement,
	unit_next: document.getElementById("UNIT_NEXT")! as HTMLButtonElement,
	format_list: document.getElementById("FORMAT_LIST")! as HTMLDivElement,
	format_back: document.getElementById("FORMAT_BACK")! as HTMLButtonElement,
	format_done: document.getElementById("FORMAT_DONE")! as HTMLButtonElement,
	icon_editor: {
		bg :document.getElementById("ICON_EDITOR_BG")! as HTMLDivElement,
		editor: document.getElementById("ICON_EDITOR")! as HTMLDivElement
	},
	header_editor: {
		bg :document.getElementById("HEADER_EDITOR_BG")! as HTMLDivElement,
		editor: document.getElementById("HEADER_EDITOR")! as HTMLDivElement
	}
};

window.addEventListener("load", async function() {
	await init();

	mel.user_icon.src = get_user().ICON_URL;
	mel.user_header.src = get_user().HEADER_URL;
	mel.user_name.value = get_user().NAME;

	//次へでプロフィール設定画面へ
	mel.welcome_next.onclick = function() {
		mel.step_welcome.style.display = "none";
		mel.step_profile.style.display = "block";
	}

	//アイコン変更(ボタンとアイコン自体のクリックの両方)
	mel.icon_change.onclick = open_icon_editor;
	mel.user_icon.onclick = open_icon_editor;
	function open_icon_editor() {
		mel.icon_editor.bg.style.display = "block";
		mel.icon_editor.editor.style.display = "block";

		mel.icon_editor.bg.onclick = function() {
			mel.icon_editor.bg.style.display = "none";
			mel.icon_editor.editor.style.display = "none";
			//適用されていたら新しいアイコンを読み直す
			mel.user_icon.src = get_user().ICON_URL + "?t=" + Date.now();
		}
	}

	//ヘッダー変更(ボタンとヘッダー自体のクリックの両方)
	mel.header_change.onclick = open_header_editor;
	mel.user_header.onclick = open_header_editor;
	function open_header_editor() {
		mel.header_editor.bg.style.display = "block";
		mel.header_editor.editor.style.display = "block";

		mel.header_editor.bg.onclick = function() {
			mel.header_editor.bg.style.display = "none";
			mel.header_editor.editor.style.display = "none";
			//適用されていたら新しいヘッダーを読み直す
			mel.user_header.src = get_user().HEADER_URL + "?t=" + Date.now();
		}
	}

	//次へでユーザー名を保存して単位設定画面へ
	mel.profile_next.onclick = async function() {
		if (mel.user_name.value == "") {
			show_dialog("ユーザー名を入力してください");
			return;
		}

		const result = await api_patch_xml<StandardAPIResult>("/api/user/self", {
			"NAME": mel.user_name.value,
			"DESCRIPTION": get_user().DESCRIPTION
		});
		if (result.STATUS == false) {
			show_dialog("エラー");
			return;
		}

		mel.step_profile.style.display = "none";
		mel.step_unit.style.display = "block";
	}

	//単位の選択肢を作る
	const unit_select_map: Record<string, HTMLSelectElement> = {};
	for (const def of unit_select_list) {
		const row = document.createElement("div");
		row.className = "UNIT_ROW";

		const name = document.createElement("span");
		name.className = "UNIT_NAME";
		name.textContent = def.name;
		row.appendChild(name);

		const select = document.createElement("select");
		for (const option of def.options) {
			const option_el = document.createElement("option");
			option_el.value = option.value;
			option_el.textContent = option.label;
			select.appendChild(option_el);
		}
		select.value = def.default_value;
		row.appendChild(select);
		unit_select_map[def.column] = select;

		const sample = document.createElement("span");
		sample.className = "UNIT_SAMPLE";
		row.appendChild(sample);

		const update_sample = function() {
			sample.textContent = "→ " + def.format[select.value](def.sample);
		};
		select.onchange = update_sample;
		update_sample();

		mel.unit_list.appendChild(row);
	}

	//フォーマットの選択肢を作る
	const format_select_map: Record<string, HTMLSelectElement> = {};
	for (const def of format_select_list) {
		const row = document.createElement("div");
		row.className = "UNIT_ROW";

		const name = document.createElement("span");
		name.className = "UNIT_NAME";
		name.textContent = def.name;
		row.appendChild(name);

		const select = document.createElement("select");
		for (const option of def.options) {
			const option_el = document.createElement("option");
			option_el.value = option.value;
			option_el.textContent = option.label;
			select.appendChild(option_el);
		}
		select.value = def.default_value;
		row.appendChild(select);
		format_select_map[def.column] = select;

		const sample = document.createElement("span");
		sample.className = "UNIT_SAMPLE";
		row.appendChild(sample);

		const update_sample = function() {
			sample.textContent = "→ " + def.format[select.value]();
		};
		select.onchange = update_sample;
		update_sample();

		mel.format_list.appendChild(row);
	}

	//開いたときに今の設定をGETでロードする(取れなければデフォルトのまま)
	try {
		const unit_result = await api_get<Record<string, string>>("/api/user/self/unit");
		apply_values(unit_select_map, unit_result);
	} catch {}
	try {
		const format_result = await api_get<Record<string, string>>("/api/user/self/format");
		apply_values(format_select_map, format_result);
	} catch {}

	//戻るでプロフィール設定画面へ
	mel.unit_back.onclick = function() {
		mel.step_unit.style.display = "none";
		mel.step_profile.style.display = "block";
	}

	//次へで単位を保存してフォーマット設定画面へ
	mel.unit_next.onclick = async function() {
		const body: Record<string, string> = {};
		for (const def of unit_select_list) {
			body[def.column] = unit_select_map[def.column].value;
		}

		try {
			const result = await api_patch_xml<StandardAPIResult>("/api/user/self/unit", body);
			if (result.STATUS == false) {
				show_dialog("エラー");
				return;
			}
		} catch {
			show_dialog("エラー");
			return;
		}

		mel.step_unit.style.display = "none";
		mel.step_format.style.display = "block";
	}

	//戻るで単位設定画面へ
	mel.format_back.onclick = function() {
		mel.step_format.style.display = "none";
		mel.step_unit.style.display = "block";
	}

	//完了でフォーマットを保存してダッシュボードへ
	mel.format_done.onclick = async function() {
		const body: Record<string, string> = {};
		for (const def of format_select_list) {
			body[def.column] = format_select_map[def.column].value;
		}

		try {
			const result = await api_patch_xml<StandardAPIResult>("/api/user/self/format", body);
			if (result.STATUS == false) {
				show_dialog("エラー");
				return;
			}
		} catch {
			show_dialog("エラー");
			return;
		}

		window.location.href = "/dashboard.html";
	}
});

//GETした今の設定を選択肢へ反映する(選択肢にない値は無視)
function apply_values(select_map: Record<string, HTMLSelectElement>, result: Record<string, string>) {
	for (const column in select_map) {
		const value = result[column];
		if (value == null) continue;

		const select = select_map[column];
		for (let i = 0; i < select.options.length; i++) {
			if (select.options[i].value === value) {
				select.value = value;
				select.dispatchEvent(new Event("change"));
				break;
			}
		}
	}
}

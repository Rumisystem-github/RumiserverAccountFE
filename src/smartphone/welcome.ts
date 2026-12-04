import { show_dialog } from "webdialog";
import { get_user, init } from "./main";
import { api_get, api_patch_xml, api_post_xml } from "../Tool/api";
import { unit_select_list } from "../Tool/unit";
import { format_select_list, date_preview } from "../Tool/format";
import type { GetTotp, PostPrepareTotp, StandardAPIResult } from "../Type/api_type";
import { Qrean } from "qrean";
let mel = {
	step_welcome: document.getElementById("STEP_WELCOME")! as HTMLDivElement,
	step_profile: document.getElementById("STEP_PROFILE")! as HTMLDivElement,
	step_unit: document.getElementById("STEP_UNIT")! as HTMLDivElement,
	step_format: document.getElementById("STEP_FORMAT")! as HTMLDivElement,
	step_totp: document.getElementById("STEP_TOTP")! as HTMLDivElement,
	totp_prepare: document.getElementById("TOTP_PREPARE")! as HTMLDivElement,
	totp_setting: document.getElementById("TOTP_SETTING")! as HTMLButtonElement,
	totp_final: document.getElementById("TOTP_FINAL")! as HTMLDivElement,
	totp_url: document.getElementById("TOTP_URL")! as HTMLAnchorElement,
	totp_qr: document.getElementById("TOTP_QR")! as HTMLImageElement,
	totp_key: document.getElementById("TOTP_KEY")! as HTMLInputElement,
	totp_code: document.getElementById("TOTP_CODE")! as HTMLInputElement,
	totp_done: document.getElementById("TOTP_DONE")! as HTMLButtonElement,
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
			sample.innerHTML = "→ " + def.format[select.value](def.sample);
		};
		select.onchange = update_sample;
		update_sample();

		mel.unit_list.appendChild(row);
	}

	//フォーマットの選択肢を作る(グループごとにFIELDSETでまとめる)
	const format_select_map: Record<string, HTMLSelectElement> = {};
	const format_row_map: Record<string, HTMLDivElement> = {};
	const format_sample_map: Record<string, HTMLSpanElement> = {};
	let current_group: string | null = null;
	let current_fieldset: HTMLFieldSetElement | null = null;
	for (const def of format_select_list) {
		if (def.group != current_group) {
			current_group = def.group;
			current_fieldset = document.createElement("fieldset");
			const legend = document.createElement("legend");
			legend.textContent = def.group;
			current_fieldset.appendChild(legend);
			mel.format_list.appendChild(current_fieldset);
		}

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
		format_row_map[def.column] = row;

		const sample = document.createElement("span");
		sample.className = "UNIT_SAMPLE";
		row.appendChild(sample);
		format_sample_map[def.column] = sample;

		const update_sample = function() {
			sample.innerHTML = "→ " + def.format[select.value]();
		};
		select.onchange = update_sample;
		update_sample();

		current_fieldset!.appendChild(row);
	}

	//日付の表示例は起算日と月の設定に同期する
	const update_date_preview = function() {
		format_sample_map["DATE"].innerHTML = "→ " + date_preview(format_select_map["DATE"].value, format_select_map["EPOCH"].value, format_select_map["MONTH"].value);
	};
	format_select_map["DATE"].onchange = update_date_preview;
	format_select_map["EPOCH"].addEventListener("change", update_date_preview);
	format_select_map["MONTH"].addEventListener("change", update_date_preview);
	update_date_preview();

	//深夜表記は24時間表記のときだけ選べる
	const update_night = function() {
		const ampm = format_select_map["TIME_AMPM"].value;
		const is_24h = ampm == "jp_24" || ampm == "en_24";
		format_select_map["NIGHT"].disabled = is_24h == false;
		format_row_map["NIGHT"].style.opacity = is_24h ? "" : "0.5";
	};
	format_select_map["TIME_AMPM"].addEventListener("change", update_night);
	update_night();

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

	//TOTPが設定済みか確認しておく(設定済みならTOTP設定画面はスキップ)
	let totp_settinged = false;
	try {
		const totp_status = await api_get<GetTotp>("/api/secure/totp");
		totp_settinged = totp_status.SETTINGED;
	} catch {}

	//完了でフォーマットを保存して、TOTP設定画面(設定済みならダッシュボード)へ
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

		if (totp_settinged) {
			await finish_welcome();
			return;
		}
		mel.step_format.style.display = "none";
		mel.step_totp.style.display = "block";
	}

	//TOTP設定開始: キーを発行してQRコードを出す
	mel.totp_setting.onclick = async function() {
		let totp_prepare: PostPrepareTotp;
		try {
			totp_prepare = await api_post_xml<PostPrepareTotp>("/api/secure/totp", {});
			if (totp_prepare.STATUS == false) {
				show_dialog("エラー");
				return;
			}
		} catch {
			show_dialog("エラー");
			return;
		}

		mel.totp_prepare.style.display = "none";
		mel.totp_final.style.display = "block";

		mel.totp_url.href = totp_prepare.URL;
		mel.totp_key.value = totp_prepare.KEY_BASE32;

		//QR
		const qrean = new Qrean();
		const img = await qrean.encode(totp_prepare.URL) as any;
		const qr_canvas = document.createElement("canvas");
		qr_canvas.width = img.width;
		qr_canvas.height = img.height;
		const ctx = qr_canvas.getContext("2d")!;
		ctx.putImageData(new ImageData(img.data, img.width, img.height), 0, 0);

		mel.totp_qr.src = qr_canvas.toDataURL("image/png");
	}

	//TOTP設定完了: コードを検証してダッシュボードへ(必須なので戻る道はない)
	mel.totp_done.onclick = async function() {
		try {
			const totp_final = await api_post_xml<PostPrepareTotp>("/api/secure/totp", { CODE: mel.totp_code.value });
			if (totp_final.STATUS == false) {
				show_dialog("エラー");
				return;
			}
		} catch {
			show_dialog("エラー");
			return;
		}

		await finish_welcome();
	}

	//初期設定の完了を記録してダッシュボードへ
	async function finish_welcome() {
		try {
			const result = await api_post_xml<StandardAPIResult>("/api/user/self/welcome", {});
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

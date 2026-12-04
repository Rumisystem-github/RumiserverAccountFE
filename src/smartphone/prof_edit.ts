import { show_dialog } from "webdialog";
import { get_user, init } from "./main";
import { api_patch_xml } from "../Tool/api";
import type { StandardAPIResult } from "../Type/api_type";
let mel = {
	user_icon: document.getElementById("USER_ICON")! as HTMLImageElement,
	user_header: document.getElementById("USER_HEADER")! as HTMLImageElement,
	user_name_view: document.getElementById("USER_NAME_VIEW")! as HTMLSpanElement,
	icon_editor: {
		bg :document.getElementById("ICON_EDITOR_BG")! as HTMLDivElement,
		editor: document.getElementById("ICON_EDITOR")! as HTMLDivElement
	},
	header_editor: {
		bg :document.getElementById("HEADER_EDITOR_BG")! as HTMLDivElement,
		editor: document.getElementById("HEADER_EDITOR")! as HTMLDivElement
	},
	user_name: document.getElementById("USER_NAME")! as HTMLInputElement,
	user_description_view: document.getElementById("USER_DESCRIPTION_VIEW")! as HTMLDivElement,
	user_description: document.getElementById("USER_DESCRIPTION")! as HTMLInputElement
};

window.addEventListener("load", async function() {
	await init();

	mel.user_icon.src = get_user().ICON_URL;
	mel.user_header.src = get_user().HEADER_URL;
	mel.user_name.value = get_user().NAME;
	mel.user_name_view.textContent = get_user().NAME;
	mel.user_description.value = get_user().DESCRIPTION;
	set_description_view();

	//ヘッダーをダブルクリックでヘッダー変更
	mel.user_header.onclick = function() {
		mel.header_editor.bg.style.display = "block";
		mel.header_editor.editor.style.display = "block";

		mel.header_editor.bg.onclick = function() {
			mel.header_editor.bg.style.display = "none";
			mel.header_editor.editor.style.display = "none";
			//適用されていたら新しいヘッダーを読み直す
			mel.user_header.src = get_user().HEADER_URL + "?t=" + Date.now();
		}
	}

	//アイコンをダブルクリックでアイコン変更
	mel.user_icon.onclick = function() {
		mel.icon_editor.bg.style.display = "block";
		mel.icon_editor.editor.style.display = "block";

		mel.icon_editor.bg.onclick = function() {
			mel.icon_editor.bg.style.display = "none";
			mel.icon_editor.editor.style.display = "none";
			//適用されていたら新しいアイコンを読み直す
			mel.user_icon.src = get_user().ICON_URL + "?t=" + Date.now();
		}
	}

	//名前をダブルクリックで名前変更(入力欄に切り替える)
	mel.user_name_view.onclick = function() {
		mel.user_name_view.style.display = "none";
		mel.user_name.style.display = "block";
		mel.user_name.focus();
	}

	//入力欄から離れたら表示に戻し、変わっていたら保存する
	mel.user_name.onblur = async function() {
		const changed = mel.user_name.value != mel.user_name_view.textContent;
		mel.user_name_view.textContent = mel.user_name.value;
		mel.user_name.style.display = "none";
		mel.user_name_view.style.display = "block";

		if (changed) {
			await save();
		}
	}

	mel.user_name.onkeydown = function(e) {
		if (e.key == "Enter") {
			mel.user_name.blur();
		}
	}

	//プロフィールをダブルクリックでプロフィール変更(入力欄に切り替える)
	let description_before = "";
	mel.user_description_view.onclick = function() {
		description_before = mel.user_description.value;
		mel.user_description_view.style.display = "none";
		mel.user_description.style.display = "block";
		mel.user_description.focus();
	}

	//入力欄から離れたら表示に戻し、変わっていたら保存する
	mel.user_description.onblur = async function() {
		const changed = mel.user_description.value != description_before;
		set_description_view();
		mel.user_description.style.display = "none";
		mel.user_description_view.style.display = "block";

		if (changed) {
			await save();
		}
	}

	//プロフィールの表示を更新する(空なら「プロフィールなし」と出す。空だとダブルクリックできないため)
	function set_description_view() {
		if (mel.user_description.value == "") {
			mel.user_description_view.textContent = "プロフィールなし";
		} else {
			mel.user_description_view.textContent = mel.user_description.value;
		}
	}
});

//名前とプロフィールを保存する
async function save() {
	const result = await api_patch_xml<StandardAPIResult>("/api/user/self", {
		"NAME": mel.user_name.value,
		"DESCRIPTION": mel.user_description.value
	});
	if (result.STATUS == false) {
		show_dialog("エラー");
		return;
	}
}

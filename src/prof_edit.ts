import { show_dialog } from "webdialog";
import { get_user, init } from "./main";
import { api_patch_xml } from "./Tool/api";
import type { StandardAPIResult } from "./Type/api_type";
let mel = {
	user_icon: document.getElementById("USER_ICON")! as HTMLImageElement,
	user_header: document.getElementById("USER_HEADER")! as HTMLImageElement,
	icon_edit_button: document.getElementById("ICON_EDIT_BUTTON")! as HTMLButtonElement,
	header_edit_button: document.getElementById("HEADER_EDIT_BUTTON")! as HTMLButtonElement,
	icon_editor: {
		bg :document.getElementById("ICON_EDITOR_BG")! as HTMLDivElement,
		editor: document.getElementById("ICON_EDITOR")! as HTMLDivElement
	},
	header_editor: {
		bg :document.getElementById("HEADER_EDITOR_BG")! as HTMLDivElement,
		editor: document.getElementById("HEADER_EDITOR")! as HTMLDivElement
	},
	user_name: document.getElementById("USER_NAME")! as HTMLInputElement,
	user_description: document.getElementById("USER_DESCRIPTION")! as HTMLInputElement,
	save_button: document.getElementById("USER_EDIT_SAVE")! as HTMLButtonElement
};

window.addEventListener("load", async function() {
	await init();

	mel.user_icon.src = get_user().ICON_URL;
	mel.user_header.src = get_user().HEADER_URL;
	mel.user_name.value = get_user().NAME;
	mel.user_description.value = get_user().DESCRIPTION;

	mel.header_edit_button.onclick = function() {
		mel.header_editor.bg.style.display = "block";
		mel.header_editor.editor.style.display = "block";

		mel.header_editor.bg.onclick = function() {
			mel.header_editor.bg.style.display = "none";
			mel.header_editor.editor.style.display = "none";
		}
	}

	mel.icon_edit_button.onclick = function() {
		mel.icon_editor.bg.style.display = "block";
		mel.icon_editor.editor.style.display = "block";

		mel.icon_editor.bg.onclick = function() {
			mel.icon_editor.bg.style.display = "none";
			mel.icon_editor.editor.style.display = "none";
		}
	}

	mel.save_button.onclick = async function() {
		const result = await api_patch_xml<StandardAPIResult>("/api/user/self", {
			"NAME": mel.user_name.value,
			"DESCRIPTION": mel.user_description.value
		});
		if (result.STATUS == false) {
			show_dialog("エラー");
			return;
		}

		window.location.reload();
	}
});
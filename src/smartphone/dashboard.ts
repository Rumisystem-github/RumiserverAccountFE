import { get_user, init } from "./main";
import { get_badge_list, render_badge } from "../Tool/badge";
let mel = {
	user: {
		header: document.getElementById("USER_HEADER")! as HTMLImageElement,
		icon: document.getElementById("USER_ICON")! as HTMLImageElement,
		name: document.getElementById("USER_NAME")! as HTMLDivElement,
		badge_list: document.getElementById("USER_BADGE_LIST")! as HTMLDivElement,
		description: document.getElementById("USER_DESCRIPTION")! as HTMLDivElement
	}
};

window.addEventListener("load", async function() {
	await init();

	mel.user.icon.src = get_user().ICON_URL;
	mel.user.header.src = get_user().HEADER_URL;
	mel.user.name.innerText = get_user().NAME;
	mel.user.description.innerText = get_user().DESCRIPTION;

	if (get_user().DESCRIPTION == "") mel.user.description.innerText = "無";

	render_badge(mel.user.badge_list, await get_badge_list(get_user().ID));
});
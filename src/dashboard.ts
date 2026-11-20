import { get_user, init } from "./main";
let mel = {
	user: {
		header: document.getElementById("USER_HEADER")! as HTMLImageElement,
		icon: document.getElementById("USER_ICON")! as HTMLImageElement,
		name: document.getElementById("USER_NAME")! as HTMLDivElement,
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
});
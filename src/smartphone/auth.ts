import { init } from "./main";

window.addEventListener("load", async function() {
	await init();

	const query = new URLSearchParams(window.location.search);
	console.log(query);
});
//スマホかどうか(ログイン画面で使っていた判定と同じ)
export function is_smartphone(): boolean {
	const ua_check = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent);
	const touch_check = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && window.innerWidth <= 768;
	return ua_check || touch_check;
}

//今開いているページの名前(例: /prof_edit.html→prof_edit、/smartphone/prof_edit.html→prof_edit)
export function page_name(): string {
	const file = window.location.pathname.substring(window.location.pathname.lastIndexOf("/") + 1);
	return file.replace(".html", "");
}

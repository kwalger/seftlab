// مؤشر تحميل هادئ بدل مربعات الهيكل العظمي: لا يظهر شيء في الانتقالات السريعة،
// ويظهر مؤشر صغير فقط إذا تأخر التحميل أكثر من ~0.4 ثانية.
export default function AppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60dvh] w-full items-center justify-center"
    >
      <div className="animate-fade-up" style={{ animationDelay: '400ms' }}>
        <span className="block h-7 w-7 animate-spin rounded-full border-[3px] border-[#2F6BFF]/20 border-t-[#2F6BFF]" />
      </div>
      <span className="sr-only">جارٍ التحميل…</span>
    </div>
  );
}

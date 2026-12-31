import { CartSteps } from "@/components/customer/CartSteps";
import { Deadline } from "@/components/customer/Deadline";
import { Hero } from "@/components/customer/Hero";
import { Shop } from "@/components/customer/Shop";
import { getStorefront } from "@/lib/storefront";
import { deadlineText, formatDateIndonesian, relativeMorning } from "@/lib/utils";

const weekday = (date: string) => formatDateIndonesian(date).split(",")[0];
const dayAndMonth = (date: string) => formatDateIndonesian(date).replace(/ \d{4}$/, "");

export default async function GuestHomePage() {
  const { settings, menu, days } = await getStorefront();
  const next = settings.is_open ? days.find((day) => day.left > 0) : undefined;
  const skipped = next ? days.slice(0, days.indexOf(next)) : [];

  return (
    <>
      {next && <CartSteps menu={menu} />}
      {next ? (
        <Hero
          title="Belum sarapan? Masih sempat!"
          text={`Pesan sekarang, onigiri lari ke mejamu ${relativeMorning(next.date)}.`}
          pose="membawa"
          hurried
        />
      ) : settings.is_open ? (
        <Hero
          title="Kuotanya habis!"
          text={`Nasinya sudah ada yang punya semua sampai ${weekday(days[days.length - 1].date)}. Coba lihat lagi besok.`}
          pose="kaget"
        />
      ) : (
        <Hero
          title="Dapurnya lagi libur"
          text="Mepep istirahat dulu. Menunya tetap bisa kamu lihat."
          pose="istirahat"
        />
      )}

      {next && (
        <div className="when">
          <div className="wrap">
            <p>
              <b>
                Diantar {relativeMorning(next.date)}, {dayAndMonth(next.date)}
              </b>
              {skipped.length === 0 && (
                <Deadline
                  key={next.date}
                  cutOffTime={settings.cut_off_time}
                  minDate={next.date}
                  initialText={deadlineText(settings.cut_off_time)}
                />
              )}
            </p>
          </div>
        </div>
      )}

      {(settings.announcement_active || skipped.length > 0) && (
        <div className="wrap">
          {settings.announcement_active && (
            <section className="note plain">
              <div>
                <h2>{settings.announcement_title}</h2>
                <p>{settings.announcement_body}</p>
              </div>
            </section>
          )}
          {next && skipped.length > 0 && (
            <section className="note">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/mepep-kaget.svg" alt="" width={1060} height={1040} />
              <div>
                <h2>Kuota {skipped.map((day) => weekday(day.date)).join(" dan ")} habis</h2>
                <p>Kamu masih bisa pesan untuk {weekday(next.date)}.</p>
              </div>
            </section>
          )}
        </div>
      )}

      <Shop menu={menu} canOrder={Boolean(next)} />
    </>
  );
}

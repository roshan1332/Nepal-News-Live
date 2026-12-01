import { cacheLife } from "next/cache";
import { groupStories } from "@/lib/cluster";
import { getNews } from "@/lib/feeds";
import { majorBreaking } from "@/lib/front";
import { seasonWindows, seasonsMissingDates } from "@/lib/season-calendar";
import { SEASON_IDS, SEASONS } from "@/lib/seasons";
import { site } from "@/lib/site";

/** This year's and next year's theme dates. Recomputed daily. */
async function seasonCalendar() {
  "use cache";
  cacheLife("days");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: site.timeZone }).format(Date.now());
  const missing = seasonsMissingDates(today);
  if (missing.length) {
    console.warn(`[seasons] ${missing.join(", ")} has no upcoming dates: add next year's to lib/seasons.ts`);
  }
  const year = Number(today.slice(0, 4));
  return seasonWindows(year, year + 1);
}

/** Each theme's colours as CSS custom properties, keyed by html[data-season]. */
function seasonCss() {
  const rule = (selector: string, vars: Record<string, string | undefined>) =>
    `${selector}{${Object.entries(vars)
      .filter(([, value]) => value)
      .map(([name, value]) => `--${name}:${value}`)
      .join(";")}}`;

  return SEASONS.map((s) => {
    const palette = Object.fromEntries(s.palette.map((color, i) => [`season-${i + 1}`, color]));
    return (
      rule(`html[data-season="${s.id}"]`, { accent: s.light.accent, "accent-ink": s.light.accentInk, ...palette }) +
      rule(`html.dark[data-season="${s.id}"]`, {
        accent: s.dark.accent,
        "accent-ink": s.dark.accentInk,
        bg: s.dark.bg,
        surface: s.dark.surface,
        elevated: s.dark.elevated,
      })
    );
  }).join("");
}

/**
 * Picks the seasonal theme before the first paint, so colours never flash.
 * It runs in the browser on every load (the date is the reader's, in
 * Kathmandu time, however long the page was cached), in this order:
 *
 *   ?theme=<id>   preview that theme;  ?theme=none   no theme
 *   major breaking story on the front page   no theme
 *   today's theme, unless the reader switched festive decorations off
 *
 * It sets html[data-season-today] (offered by the festive toggle) and
 * html[data-season] (applied).
 */
export async function SeasonHead() {
  const [calendar, news] = await Promise.all([seasonCalendar(), getNews()]);
  const calm = majorBreaking(groupStories(news.stories), news.updatedAt ?? 0) !== null;
  const config = JSON.stringify({ cal: calendar, ids: SEASON_IDS, calm }).replace(/</g, "\\u003c");

  const script =
    `(function(){var d=document.documentElement,c=${config},s=null,q=null,p={};` +
    `try{q=new URLSearchParams(location.search).get('theme')}catch(e){}` +
    `try{new Intl.DateTimeFormat('en-US',{timeZone:'${site.timeZone}',year:'numeric',month:'2-digit',day:'2-digit'})` +
    `.formatToParts(new Date()).forEach(function(x){p[x.type]=x.value})}catch(e){}` +
    `var t=p.year+'-'+p.month+'-'+p.day;` +
    `for(var i=0;i<c.cal.length;i++){var w=c.cal[i];if(w[1]<=t&&t<=w[2]){s=w[0];break}}` +
    `if(q){s=c.ids.indexOf(q)>-1?q:null;if(s)d.setAttribute('data-season-preview','')}` +
    `else if(c.calm){d.setAttribute('data-calm','');s=null}` +
    `if(!s)return;d.setAttribute('data-season-today',s);` +
    `var off=false;if(!q){try{off=localStorage.getItem('nnl:festive')==='off'}catch(e){}}` +
    `if(!off)d.setAttribute('data-season',s)})();`;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: seasonCss() }} />
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
}

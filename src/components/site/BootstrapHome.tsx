import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CodeWindow } from "@/components/bootstrap/CodeWindow";
import { CARD, CHART_HTML, DARK_HTML, FORM_HTML, LOOKS, RAMPS, SCREEN_HTML, wallIcons } from "@/components/bootstrap/data";
import { ChartDemo, DarkDemo, FormDemo, LangDemo, LookDemo, ScreenDemo, ShadesDemo, TableDemo } from "@/components/bootstrap/demos";
import { Icons } from "@/components/bootstrap/Icons";
import { LookProvider } from "@/components/bootstrap/look";
import { Opening } from "@/components/bootstrap/Opening";
import { Rule } from "@/components/bootstrap/Rule";
import { Ground } from "@/components/folder/Ground";
import { HomeBar } from "@/components/home/HomeBar";
import { HomeFooter } from "@/components/home/HomeFooter";
import { shadesOf } from "@/components/home/shades";
import { Button } from "@/components/ui/button";
import { GROUPS, UI_COMPONENTS } from "@/lib/ui-theme/components";
import { RELEASES, UI_RELEASE } from "@/lib/ui-theme/versions";
import { Ad } from "./Ad";
import "@/components/folder/folder-page.css";
import "@/components/bootstrap/bootstrap-page.css";

const COUNT = UI_COMPONENTS.length;
const SETUP = `<link rel="stylesheet" href="css/ui.css">\n<script src="js/ui.js" defer></script>`;

const QUESTIONS = [
  ["Do I need ui.js?", "Only for parts that move or react, such as the Select menu, the Data table and charts. Each component page says if it needs ui.js."],
  ["Can I change the theme later?", "Yes. Make a new ui.css in Theme Builder and replace the old file. The components read their colours and corners from it, so their code stays the same."],
  ["Does it work without Laravel?", "Yes. Every component has an HTML version next to the Blade one. Pick HTML and paste it into any page that loads Bootstrap 5."],
  ["Are the icons free to use?", "Yes, in personal and commercial projects. They come from Phosphor, under the MIT licence."],
  ["Is it made by the Bootstrap team?", "No. It's a separate project that builds on Bootstrap."],
] as const;

function Part({ id, title, text, more, children }: { id: string; title: string; text: ReactNode; more?: [string, string]; children: ReactNode }) {
  return (
    <section className="bp-part" aria-labelledby={id}>
      <Rule />
      <div className="bp-part-head">
        <h2 id={id}>{title}</h2>
        <p>{text}</p>
        {more && (
          <Link href={more[1]} className="bp-more">
            {more[0]}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Card({ title, text, href, wide, children }: { title: string; text: ReactNode; href?: [string, string]; wide?: "full" | "more" | "less"; children: ReactNode }) {
  return (
    <article className="bp-card" data-wide={wide}>
      <h3>{title}</h3>
      <p>
        {text}
        {href && (
          <>
            {" "}
            <Link href={href[1]}>{href[0]}</Link>
          </>
        )}
      </p>
      <div className="bp-card-live">{children}</div>
    </article>
  );
}

/** The Bootstrap+ page: the code beside what it makes, a live example of each thing it adds, the icons, and how to start. */
export function BootstrapHome() {
  return (
    <>
      <HomeBar plus />
      <main id="main" className="fp bp" style={shadesOf("bootstrap") as CSSProperties}>
        <LookProvider looks={LOOKS}>
          <div className="fp-top bp-top">
            <Ground id="bootstrap" />
            <h1>Give Bootstrap your own look.</h1>
            <p className="bp-lead">
              Bootstrap+ is a theme, {COUNT} components and 1,500+ icons for Bootstrap 5. Add a class like <code>ui-card</code> or <code>ui-btn</code>, and your page takes on your theme.
            </p>
            <div className="bp-go">
              <Button asChild size="lg">
                <Link href="/components">See the components</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/theme-builder">Make a theme</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/icons">Find an icon</Link>
              </Button>
            </div>
            <Opening />
          </div>

          <Part
            id="what-you-get"
            title="What it adds to Bootstrap"
            text="Your markup stays plain Bootstrap. These are real pages with ui.css on them, so try them. The look you pick changes them all."
          >
            <div className="bp-grid">
              <Card wide="full" title="Every screen size" text="Use Bootstrap’s own grid. Many ui- classes take a size in front too, such as md:ui-btn-lg." href={["See the utilities", "/components/utilities"]}>
                <ScreenDemo html={SCREEN_HTML} />
              </Card>
              <Card wide="less" title="One theme file" text="Colours, corners, borders and type are variables in ui.css. Change them once and every page follows." href={["Open Theme Builder", "/theme-builder"]}>
                <LookDemo />
              </Card>
              <Card wide="more" title="Shades of every colour" text="Pick six colours. Theme Builder makes eleven shades of each, ready as classes for text, borders and backgrounds." href={["Open the colour library", "/colors"]}>
                <ShadesDemo ramps={RAMPS} />
              </Card>
              <Card title="Dark mode" text="Set one attribute on the page. Every component has its dark colours already.">
                <DarkDemo html={DARK_HTML} />
              </Card>
              <Card title="Fields that match" text="Dates, times, menus and colours open in your theme, not in the browser’s. They are normal form fields underneath.">
                <FormDemo html={FORM_HTML} />
              </Card>
              <Card wide="more" title="Charts from a table" text="Write a plain table and add one attribute. Screen readers and search engines still get the table." href={["See the charts", "/components/column-chart"]}>
                <ChartDemo html={CHART_HTML} />
              </Card>
              <Card wide="less" title="Blade or HTML" text="In Laravel, use the Blade component. Anywhere else, paste the HTML. Both make the same card.">
                <LangDemo {...CARD} />
              </Card>
              <Card wide="full" title="A table for admin pages" text="Search it, filter by status, or tick a few rows. In Laravel it takes your list as it is, with no controller for the pages." href={["See the data table", "/components/data-table"]}>
                <TableDemo />
              </Card>
            </div>
          </Part>

          <Part id="icons" title="Icons that belong with it" text="1,500+ icons in six weights. They take the size and colour of the text beside them, and the components use the same set." more={["Open all icons", "/icons"]}>
            <Icons icons={wallIcons()} />
          </Part>

          <Part id="how-it-works" title="How it works" text="Two files and some copying. There is nothing to install from npm, and no build step.">
            <ol className="bp-steps">
              <li>
                <h3>1. Add the two files</h3>
                <p>
                  Put them after Bootstrap. <Link href="/components/install">Download ui.css and ui.js</Link>
                </p>
                <CodeWindow file="page.html" code={`<!-- Below your Bootstrap line -->\n${SETUP}`} copy="Copy the two lines" copyText={SETUP} />
              </li>
              <li>
                <h3>2. Copy a component</h3>
                <p>
                  Paste it where you need it. <Link href="/components">See the components</Link>
                </p>
                <CodeWindow file="orders.html" code={CARD.html} copy="Copy the component" />
              </li>
              <li>
                <h3>3. Make it yours</h3>
                <p>
                  Replace ui.css when you want another look. Your pages keep their code. <Link href="/theme-builder">Make a theme</Link>
                </p>
                <LookDemo below />
              </li>
            </ol>
          </Part>
        </LookProvider>

        <Part id="components" title={`All ${COUNT} components`} text="Each page has a preview, the code in Blade and HTML, its options, and notes on when to use it.">
          <div className="bp-names">
            {GROUPS.map((g) => (
              <section key={g.id} aria-labelledby={`g-${g.id}`}>
                <h3 id={`g-${g.id}`}>{g.label}</h3>
                <ul>
                  {UI_COMPONENTS.filter((c) => c.group === g.id).map((c) => (
                    <li key={c.id}>
                      <Link href={`/components/${c.id}`}>{c.name}</Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </Part>

        <div className="bp-end">
          <Rule />
          <section aria-labelledby="for-you">
            <h2 id="for-you">Is it for you?</h2>
            <p>
              Bootstrap+ is for people who already use Bootstrap 5, above all in Laravel, and are tired of every admin page looking the same. Your markup stays plain Bootstrap. The two files add a layer on top, with class
              names that start with <code>ui-</code>, so nothing of yours is overwritten.
            </p>
            <p>If you stop using it, take the two lines out and your pages are Bootstrap again.</p>
            <p>
              It&apos;s a poor fit if your project uses Tailwind, or an older Bootstrap. The components count on Bootstrap 5&apos;s grid, spacing and variables.
            </p>
            <h2 id="new">What&apos;s new</h2>
            <ul className="bp-new">
              {RELEASES.slice(0, 3).map((r) => (
                <li key={r.version}>
                  <Link href="/components/whats-new">
                    <span>{r.version}</span>
                    {r.title}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="bp-note">ui.css {UI_RELEASE}. Not affiliated with Bootstrap.</p>
          </section>
          <section aria-labelledby="questions">
            <h2 id="questions">Common questions</h2>
            <dl>
              {QUESTIONS.map(([q, a]) => (
                <div key={q}>
                  <dt>{q}</dt>
                  <dd>{a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <Ad />
      </main>
      <HomeFooter />
    </>
  );
}

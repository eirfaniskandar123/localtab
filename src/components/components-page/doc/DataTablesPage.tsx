import Link from "next/link";
import { Code } from "./Code";
import { DocsPage } from "./DocsPage";
import { GET_STARTED } from "./InstallPage";
import { Part } from "./parts";
import { TableCompare, TableOnPhone } from "./TableCompare";
import { ClassTable } from "./UtilityParts";

const ONE_TABLE = `<div class="ui-datatables">
  <table id="orders" class="table table-striped" style="width: 100%">
    …
  </table>
</div>`;

const EVERY_PAGE = `{{-- resources/views/layouts/app.blade.php --}}
<body class="ui-datatables">`;

const COVERS: [string, string][] = [
  ["DataTables 1.x and 2.x", "Their class names differ (.dataTables_wrapper, .dt-container). Both are covered."],
  ["Plain or Bootstrap 5", "With DataTables' own CSS or its Bootstrap 5 CSS (dataTables.bootstrap5.css)."],
  ["Search, entries menu, info, pages", "Drawn like ui.css fields and pages, in your corners and colours."],
  ["Sorting arrows", "The sorted column's arrow in your main colour."],
  ["Responsive", "A round + button opens a row with the folded columns; − closes it."],
  ["scrollX and scrollY", "The header and body parts DataTables splits the table into stay one box."],
  ["Striped, hover, ticked rows", "table-striped or stripe, hover, and the Select extension's ticked rows."],
  ["Light and dark", 'Follows data-bs-theme="dark", like the rest of ui.css.'],
  ["Only DataTables", "With the class on <body>, other tables and Laravel's ->links() pagination stay as they are."],
];

export function DataTablesPage() {
  return (
    <DocsPage
      current="datatables"
      group="Get started"
      title="Using DataTables"
      lead="Pages that use the DataTables jQuery plugin can keep their code. One class gives them the look of your theme."
      adds={{ what: "the DataTables look", since: 5 }}
      stage={<TableCompare />}
      places={[
        { id: "look", name: "With and without" },
        { id: "add", name: "Add it" },
        { id: "phones", name: "On phones" },
        { id: "covers", name: "What it covers" },
        { id: "leave-out", name: "Leave it out" },
      ]}
      before={GET_STARTED.install}
      after={GET_STARTED["whats-new"]}
    >
      <Part id="add" title="Add it">
        <ol className="cx-steps">
          <li>
            <h3>Have ui.css in your page</h3>
            <p>
              Use version 2.4 or later. It can go before or after DataTables&apos; own CSS. Don&apos;t have it yet? <Link href="/components/install">Add ui.css</Link>.
            </p>
          </li>
          <li>
            <h3>Put the class around the table</h3>
            <p>Without this class nothing changes, so adding ui.css never changes a DataTables page by itself.</p>
            <Code name={<span>One table</span>} code={ONE_TABLE} copy="Copy the lines for one table" />
          </li>
          <li>
            <h3>Or put it on every page</h3>
            <p>Do you have many tables? Put the class on the page itself instead, in your layout.</p>
            <Code name={<span>Every page</span>} code={EVERY_PAGE} copy="Copy the layout line" />
          </li>
        </ol>
      </Part>
      <Part
        id="phones"
        title="On phones"
        text={
          <>
            Turn on DataTables&apos; Responsive extension with <code>responsive: true</code>. Columns that don&apos;t fit fold away, and a round + opens them underneath.
          </>
        }
      >
        <TableOnPhone />
      </Part>
      <Part id="covers" title="What it covers">
        <ClassTable plain head={["What", "How it looks"]} rows={COVERS} />
        <p className="cx-lead cx-after">Other extensions, like Buttons or SearchPanes, keep their own look.</p>
      </Part>
      <Part
        id="leave-out"
        title="Leave it out"
        text={
          <>
            No DataTables in your project? In <Link href="/theme-builder">Theme Builder</Link>&apos;s Export step, untick DataTables to keep it out of your ui.css.
          </>
        }
      />
    </DocsPage>
  );
}

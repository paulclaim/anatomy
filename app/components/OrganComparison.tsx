import type { Organ } from "../i18n/merge";
import type { UiDictionary } from "../i18n/types";
import { OrganArt } from "./OrganArt";

export function Measure({ children }: { children: string }) {
  return <bdi dir={/^[\d(]/.test(children.trim()) ? "ltr" : "auto"}>{children}</bdi>;
}

export function OrganComparison({ organ, reference, t }: { organ: Organ; reference: Organ; t: UiDictionary }) {
  const rows = [
    { label: t.nav.systems, current: organ.system, other: reference.system },
    { label: t.compare.primaryRole, current: organ.function, other: reference.function },
    { label: t.info.size, current: organ.size, other: reference.size },
    { label: t.info.weight, current: organ.weight, other: reference.weight },
  ];
  return (
    <table className="organ-comparison">
      <thead>
        <tr>
          <td />
          {[organ, reference].map((item) => (
            <th key={item.id} scope="col">
              <OrganArt organ={item} asset="thumb" alt="" size={64} />
              {item.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, current, other }) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td><Measure>{current}</Measure></td>
            <td><Measure>{other}</Measure></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

import React, { useRef } from "react";
import { useTabIndicator } from "../../hooks/useTabIndicator";
import { BUTTON_TYPE, KEY } from "../../constants";
import "./Tabs.css";

export interface TabItem {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
  /** Makes the tab a link. A row with any `href` is rendered as navigation. */
  href?: string;
}

export interface TabsProps {
  items: TabItem[];
  /** The `id` of the selected tab. */
  value: string;
  onChange?: (id: string, item: TabItem) => void;
  /** Render a link tab with your router's link. Spread `props` onto it. Default: `<a>`. */
  renderLink?: (
    props: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string },
    item: TabItem
  ) => React.ReactNode;
  /** The accessible name of the row. */
  ariaLabel?: string;
  className?: string;
}

function Tabs({ items, value, onChange, renderLink, ariaLabel, className = "" }: TabsProps) {
  const indicatorRef = useTabIndicator();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const isNavigation = items.some((item) => item.href !== undefined);

  const select = (item: TabItem) => onChange?.(item.id, item);

  const tabProps = (item: TabItem) => ({
    className: `nq-tab ${item.id === value ? "nq-tab-active" : ""}`,
    // Lets the CSS reserve the bolder, selected width so neighbours don't shift.
    "data-label": typeof item.label === "string" && !item.icon ? item.label : undefined,
  });

  const content = (item: TabItem) => (
    <>
      {item.icon}
      {item.label}
    </>
  );

  if (isNavigation) {
    return (
      <nav aria-label={ariaLabel} className={`nq-tabs-nav ${className}`}>
        <ul ref={indicatorRef} className="nq-tabs">
          {items.map((item) => {
            const props = {
              ...tabProps(item),
              href: item.href ?? "",
              "aria-current": item.id === value ? ("page" as const) : undefined,
              onClick: () => select(item),
              children: content(item),
            };
            return (
              <li key={item.id} className="nq-tabs-item">
                {item.disabled || item.href === undefined ? (
                  <button type={BUTTON_TYPE.BUTTON} {...tabProps(item)} disabled={item.disabled} onClick={() => select(item)}>
                    {content(item)}
                  </button>
                ) : renderLink ? (
                  renderLink(props, item)
                ) : (
                  <a {...props} />
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  const enabled = items.filter((item) => !item.disabled);
  // One tab stop for the row: the selected tab, or the first usable one.
  const focusable = enabled.find((item) => item.id === value) ?? enabled[0];

  const onKeyDown = (event: React.KeyboardEvent, item: TabItem) => {
    const index = enabled.indexOf(item);
    const targets: Record<string, number> = {
      [KEY.ARROW_RIGHT]: (index + 1) % enabled.length,
      [KEY.ARROW_LEFT]: (index - 1 + enabled.length) % enabled.length,
      [KEY.HOME]: 0,
      [KEY.END]: enabled.length - 1,
    };
    const next = enabled[targets[event.key]];
    if (!next) return;
    event.preventDefault();
    buttons.current.get(next.id)?.focus();
    select(next);
  };

  return (
    <div ref={indicatorRef} role="tablist" aria-label={ariaLabel} className={`nq-tabs ${className}`}>
      {items.map((item) => (
        <button
          key={item.id}
          ref={(node) => {
            if (node) buttons.current.set(item.id, node);
            else buttons.current.delete(item.id);
          }}
          type={BUTTON_TYPE.BUTTON}
          role="tab"
          aria-selected={item.id === value}
          tabIndex={item === focusable ? 0 : -1}
          disabled={item.disabled}
          onClick={() => select(item)}
          onKeyDown={(event) => onKeyDown(event, item)}
          {...tabProps(item)}
        >
          {content(item)}
        </button>
      ))}
    </div>
  );
}

export default Tabs;

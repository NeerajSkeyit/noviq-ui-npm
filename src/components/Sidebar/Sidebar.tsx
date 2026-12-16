import React, { useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "../Icon/Icon";
import { useEscapeLayer } from "../../hooks/useEscapeLayer";
import { useOverlayZIndex } from "../../hooks/useOverlayZIndex";
import { useText } from "../../hooks/useText";
import { BUTTON_TYPE } from "../../constants";
import "./Sidebar.css";

export interface SidebarLink {
  id: string;
  label: React.ReactNode;
  /** Makes the entry a link. Without it the entry is a button. */
  href?: string;
  onClick?: () => void;
}

export interface SidebarItem extends SidebarLink {
  icon?: React.ReactNode;
  /** Two or more make an expandable group. Exactly one makes the item go straight to it. */
  children?: SidebarLink[];
}

export interface SidebarProps {
  items: SidebarItem[];
  isOpen: boolean;
  onClose: () => void;
  /** The `id` of the current page: an item's or a child's. */
  activeId?: string;
  /** Shown in the header. */
  logo?: React.ReactNode;
  /** Shown below the list, which scrolls on its own. */
  footer?: React.ReactNode;
  /** Render a link entry with your router's link. Spread `props` onto it. Default: `<a>`. */
  renderLink?: (
    props: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string },
    link: SidebarLink
  ) => React.ReactNode;
  /** The accessible name of the navigation. Default: the `sidebarLabel` text. */
  ariaLabel?: string;
  className?: string;
}

/** The id of the group that holds `activeId`, if any. */
const groupOf = (items: SidebarItem[], activeId?: string) =>
  items.find((item) => item.children?.some((child) => child.id === activeId))?.id;

function Sidebar({
  items,
  isOpen,
  onClose,
  activeId,
  logo,
  footer,
  renderLink,
  ariaLabel,
  className = "",
}: SidebarProps) {
  useEscapeLayer(isOpen, onClose);
  const zIndex = useOverlayZIndex(isOpen);
  const t = useText();

  const activeGroup = groupOf(items, activeId);
  const [openId, setOpenId] = useState(activeGroup);
  // Follow the current page when it moves to another group.
  const [seenGroup, setSeenGroup] = useState(activeGroup);
  if (seenGroup !== activeGroup) {
    setSeenGroup(activeGroup);
    setOpenId(activeGroup);
  }

  const choose = (link: SidebarLink) => {
    link.onClick?.();
    onClose();
  };

  const entry = (
    link: SidebarLink,
    entryClassName: string,
    content: React.ReactNode,
    isCurrent: boolean
  ) => {
    if (link.href === undefined) {
      return (
        <button
          type={BUTTON_TYPE.BUTTON}
          className={entryClassName}
          aria-current={isCurrent ? "page" : undefined}
          onClick={() => choose(link)}
        >
          {content}
        </button>
      );
    }
    const props = {
      href: link.href,
      className: entryClassName,
      "aria-current": isCurrent ? ("page" as const) : undefined,
      onClick: () => choose(link),
      children: content,
    };
    return renderLink ? renderLink(props, link) : <a {...props} />;
  };

  const label = (item: SidebarItem) => (
    <span className="nq-sidebar-label">
      {item.icon && <span className="nq-sidebar-icon">{item.icon}</span>}
      <span>{item.label}</span>
    </span>
  );

  return createPortal(
    <>
      {isOpen && <div className="nq-sidebar-overlay" style={{ zIndex }} onClick={onClose} />}
      <div
        className={`nq-sidebar ${isOpen ? "nq-sidebar-open" : ""} ${className}`}
        // One above its own backdrop, which is one step below the next overlay up.
        style={{ zIndex: zIndex ? `calc(${zIndex} + 1)` : undefined }}
        aria-hidden={!isOpen}
      >
        {logo && <div className="nq-sidebar-header">{logo}</div>}
        <nav className="nq-sidebar-nav" aria-label={ariaLabel ?? t("sidebarLabel")}>
          <ul className="nq-sidebar-list">
            {items.map((item) => {
              const children = item.children ?? [];
              const isGroup = children.length > 1;
              // A single child is where its parent goes.
              const target = children.length === 1 ? children[0] : item;
              const isOpenGroup = isGroup && openId === item.id;
              const holdsActive = isGroup && activeGroup === item.id;
              const isCurrent = !isGroup && (activeId === item.id || activeId === target.id);
              const itemClassName = `nq-sidebar-item ${isCurrent ? "nq-sidebar-item-current" : ""} ${
                isOpenGroup || holdsActive ? "nq-sidebar-item-open" : ""
              }`;

              return (
                <li key={item.id}>
                  {isGroup ? (
                    <button
                      type={BUTTON_TYPE.BUTTON}
                      className={itemClassName}
                      aria-expanded={isOpenGroup}
                      onClick={() => {
                        item.onClick?.();
                        setOpenId(isOpenGroup ? undefined : item.id);
                      }}
                    >
                      {label(item)}
                      <ChevronDown size={16} className="nq-sidebar-chevron" />
                    </button>
                  ) : (
                    entry(target, itemClassName, label(item), isCurrent)
                  )}
                  {isOpenGroup && (
                    <ul className="nq-sidebar-sublist">
                      {children.map((child) => (
                        <li key={child.id}>
                          {entry(
                            child,
                            `nq-sidebar-subitem ${
                              activeId === child.id ? "nq-sidebar-subitem-current" : ""
                            }`,
                            child.label,
                            activeId === child.id
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        {footer && <div className="nq-sidebar-footer">{footer}</div>}
      </div>
    </>,
    document.body
  );
}

export default Sidebar;

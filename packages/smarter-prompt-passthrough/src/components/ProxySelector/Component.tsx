import { gettext } from "@smarter/common";

import { type Proxy } from "../Proxies";

import "./styles.css";

interface ProxySelectorProps {
  proxies: Proxy[];
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}

/** The Proxies that the user may use, by name. An inactive Proxy is listed, but can't be chosen. */
function ProxySelector({ proxies, value, onChange }: ProxySelectorProps) {
  return (
    <select
      aria-label={gettext("Proxy")}
      className="form-select form-select-sm"
      style={{ width: "220px" }}
      value={value}
      onChange={onChange}
    >
      {proxies.length === 0 && <option value="">{gettext("No proxies available")}</option>}
      {proxies.map((proxy) => (
        <option key={proxy.name} value={proxy.name} disabled={!proxy.isActive}>
          {proxy.name}
        </option>
      ))}
    </select>
  );
}

export default ProxySelector;

import { useEffect, useState } from "react";
import { tasksApi, BASE_URL } from "../api/tasksApi";

export function ConnectionStatus() {
  const [state, setState] = useState("checking"); // checking | online | offline

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        await tasksApi.health();
        if (!cancelled) setState("online");
      } catch {
        if (!cancelled) setState("offline");
      }
    }

    check();
    const interval = setInterval(check, 15000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className={`connection connection--${state}`}>
      <span className="connection__dot" aria-hidden="true" />
      <div>
        <p className="connection__label">
          {state === "online" && "API connected"}
          {state === "offline" && "API unreachable"}
          {state === "checking" && "Checking API\u2026"}
        </p>
        <p className="connection__url">{BASE_URL}</p>
      </div>
    </div>
  );
}

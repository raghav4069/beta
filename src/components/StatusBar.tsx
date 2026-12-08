import { AlarmClock, Bluetooth, BellOff, BatteryCharging, Flashlight, Plane, Signal, Wifi, MapPin, Zap } from "lucide-react";
import { fmtTime, useBattery, useNow } from "../hooks";
import { useStore } from "../store";

export function StatusBar({ className = "" }: { className?: string }) {
  const now = useNow(5000);
  const bat = useBattery();
  const { quick } = useStore();
  return (
    <div className={`flex h-9 items-center justify-between px-6 text-[13px] font-medium text-white ${className}`} style={{ textShadow: "0 1px 6px rgba(0,0,0,0.5)" }}>
      <div className="flex items-center gap-2">
        <span>{fmtTime(now)}</span>
        {quick.dnd && <BellOff size={13} />}
        {quick.flash && <Flashlight size={13} />}
        {quick.saver && <Zap size={13} />}
      </div>
      <div className="flex items-center gap-1.5">
        <AlarmClock size={14} />
        {quick.location && !quick.airplane && <MapPin size={13} />}
        {quick.airplane ? (
          <Plane size={14} />
        ) : (
          <>
            {quick.bt && <Bluetooth size={14} />}
            {quick.wifi && <Wifi size={14} />}
            <Signal size={13} />
          </>
        )}
        <span className="ml-0.5 flex items-center gap-0.5">
          {bat.level}%
          {bat.charging ? (
            <BatteryCharging size={16} />
          ) : (
            <span className="relative ml-0.5 block h-[11px] w-[20px] rounded-[3px] border border-white/80 p-[1.5px]">
              <span className="block h-full rounded-[1.5px] bg-white" style={{ width: `${bat.level}%` }} />
              <span className="absolute -right-[3px] top-[2px] h-[5px] w-[2px] rounded-r bg-white/80" />
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

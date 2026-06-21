// src/admincomponents/NotificationBell.js
import React, { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { database } from "../services/FirebaseService";
import { FaBell } from "react-icons/fa";



const NotificationBell = ({ attendance, employees, schedules }) => {
  const [notifications, setNotifications] = useState({
    lateToday: [],
    leaveRequests: [],
    cashAdvanceRequests: [],
  });
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const today = new Date()
      .toLocaleString("en-US", { timeZone: "Asia/Manila" })
      .split(",")[0]
      .split("/");
    const formattedToday = `${today[2]}-${today[0].padStart(2, "0")}-${today[1].padStart(2, "0")}`;

    const lateToday = attendance.filter((entry) => {
      const inDate = entry.InFormatted?.split(" ")[0];
      const inTime = entry.InFormatted?.split(" ")[1];
      const employee = employees.find(emp => emp.EmployeeKey === entry.EmployeeKey);
      const schedule = schedules[employee?.scheduleId];

      if (inDate !== formattedToday || !schedule?.timeIn || !inTime) return false;

      const toSeconds = (t) => {
        const [h, m] = t.split(":").map(Number);
        return h * 3600 + m * 60;
      };

      return toSeconds(inTime) > toSeconds(schedule.timeIn) + 900;
    });

    onValue(ref(database, "LeaveRequests"), (snapshot) => {
      const leaveData = snapshot.exists() ? Object.values(snapshot.val()) : [];
      setNotifications((prev) => ({ ...prev, leaveRequests: leaveData }));
    });

    onValue(ref(database, "CashAdvanceData"), (snapshot) => {
      const cashData = snapshot.exists() ? Object.values(snapshot.val()) : [];
      setNotifications((prev) => ({ ...prev, cashAdvanceRequests: cashData }));
    });

    setNotifications((prev) => ({ ...prev, lateToday }));
  }, [attendance, employees, schedules]);

  const totalCount =
    notifications.lateToday.length +
    notifications.leaveRequests.length +
    notifications.cashAdvanceRequests.length;

  return (
    <div className="position-relative" style={{ cursor: "pointer" }}>
      <div onClick={() => setShowDropdown(!showDropdown)} className="position-relative">
        <FaBell size={24} />
        {totalCount > 0 && (
          <span className="badge badge-danger position-absolute top-0 start-100 translate-middle p-1 rounded-circle">
            {totalCount}
          </span>
        )}
      </div>

      {showDropdown && (
        <div
          className="card position-absolute bg-white shadow border"
          style={{ right: 0, width: "300px", zIndex: 1000 }}
        >
          <div className="card-header">Notifications</div>
          <div className="card-body" style={{ maxHeight: "300px", overflowY: "auto" }}>
            <ul className="list-group list-group-flush">
              {notifications.lateToday.map((entry, index) => {
                const emp = employees.find(e => e.EmployeeKey === entry.EmployeeKey) || {};
                return (
                  <li className="list-group-item" key={`late-${index}`}>
                    ⚠️ <strong>{emp.firstname} {emp.lastname}</strong> was late today.
                  </li>
                );
              })}
              {notifications.leaveRequests.map((req, index) => (
                <li className="list-group-item" key={`leave-${index}`}>
                  📄 <strong>{req.name}</strong> requested leave on {req.date}.
                </li>
              ))}
              {notifications.cashAdvanceRequests.map((req, index) => (
                <li className="list-group-item" key={`cash-${index}`}>
                  💰 <strong>{req.name}</strong> requested ₱{req.amount}.
                  
                </li>
              ))}
              {totalCount === 0 && (
                <li className="list-group-item text-muted">No new notifications</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;

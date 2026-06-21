// DashboardNotifications.js
import React, { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { database } from "../services/FirebaseService";

const DashboardNotifications = ({ attendance, employees, schedules }) => {
  const [notifications, setNotifications] = useState({
    lateToday: [],
    leaveRequests: [],
    cashAdvanceRequests: [],
  });

  useEffect(() => {
    const today = new Date()
      .toLocaleString("en-US", { timeZone: "Asia/Manila" })
      .split(",")[0]
      .split("/");
    const formattedToday = `${today[2]}-${today[0].padStart(2, "0")}-${today[1].padStart(2, "0")}`;

    // Filter late today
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

    // Leave requests
    const leaveRef = ref(database, "LeaveRequests");
    onValue(leaveRef, (snapshot) => {
      const leaveData = snapshot.exists() ? Object.values(snapshot.val()) : [];
      setNotifications((prev) => ({ ...prev, leaveRequests: leaveData }));
    });

    // Cash advance requests
    const cashRef = ref(database, "CashAdvanceData");
    onValue(cashRef, (snapshot) => {
      const cashData = snapshot.exists() ? Object.values(snapshot.val()) : [];
      setNotifications((prev) => ({ ...prev, cashAdvanceRequests: cashData }));
    });

    setNotifications((prev) => ({ ...prev, lateToday }));
  }, [attendance, employees, schedules]);

  return (
    <div className="card mt-4">
      <div className="card-header">
        <h5 className="mb-0">Notifications</h5>
      </div>
      <div className="card-body">
        <ul className="list-group">

          {notifications.lateToday.length > 0 && (
            <>
              <li className="list-group-item active">Late Today</li>
              {notifications.lateToday.map((entry, index) => {
                const emp = employees.find(e => e.EmployeeKey === entry.EmployeeKey) || {};
                return (
                  <li className="list-group-item" key={`late-${index}`}>
                    ⚠️ {emp.firstname} {emp.lastname} was late today at {entry.InFormatted.split(" ")[1]}
                  </li>
                );
              })}
            </>
          )}

          {notifications.leaveRequests.length > 0 && (
            <>
              <li className="list-group-item active">Leave Requests</li>
              {notifications.leaveRequests.map((req, index) => (
                <li className="list-group-item" key={`leave-${index}`}>
                  📄 {req.name} requested leave on {req.date} ({req.reason})
                </li>
              ))}
            </>
          )}

          {notifications.cashAdvanceRequests.length > 0 && (
            <>
              <li className="list-group-item active">Cash Advance Requests</li>
              {notifications.cashAdvanceRequests.map((req, index) => (
                <li className="list-group-item" key={`cash-${index}`}>
                  💰 {req.name} requested ₱{req.amount} on {req.date}
                </li>
              ))}
            </>
          )}

          {notifications.lateToday.length === 0 &&
            notifications.leaveRequests.length === 0 &&
            notifications.cashAdvanceRequests.length === 0 && (
              <li className="list-group-item text-muted">No new notifications</li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default DashboardNotifications;

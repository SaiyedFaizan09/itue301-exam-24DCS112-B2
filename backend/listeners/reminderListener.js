const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on(
  'appointment-booked',
  async ({ appointmentNo, doctorName, date, timeSlot }) => {
    try {
      console.log(
        `[REMINDER] start ${new Date().toISOString()} appointment=${appointmentNo} doctor="${doctorName}" date=${date} slot=${timeSlot}`
      );
      await new Promise((resolve) => setTimeout(resolve, 2000));
      console.log(
        `[REMINDER] done ${new Date().toISOString()} appointment=${appointmentNo}`
      );
    } catch (err) {
      console.error(
        `[REMINDER] error ${new Date().toISOString()} appointment=${appointmentNo}:`,
        err.message
      );
    }
  }
);

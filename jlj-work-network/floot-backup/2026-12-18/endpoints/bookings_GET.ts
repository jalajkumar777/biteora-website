import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const bookings = await db.selectFrom("jljBookings")
      .innerJoin("jljJobs", "jljBookings.jobId", "jljJobs.id")
      .select(["jljBookings.id", "jljBookings.dealCode", "jljBookings.status", "jljBookings.agreedPay", "jljBookings.currency", "jljBookings.createdAt", "jljBookings.employerUserId", "jljBookings.workerUserId", "jljBookings.arrivalVerifiedAt", "jljJobs.title", "jljJobs.workArea", "jljJobs.companyName"])
      .where((eb) => eb.or([eb("jljBookings.employerUserId", "=", String(user.id)), eb("jljBookings.workerUserId", "=", String(user.id))]))
      .orderBy("jljBookings.createdAt", "desc").limit(100).execute();
    return Response.json({ bookings });
  } catch {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
}

import { ReadSession } from "../../session.js";
import { GetTurso } from "../../turso.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  // A suspended account counts as signed in here so the dashboard can show why.
  const Session = await ReadSession(req, GetTurso());
  res.status(200).json(Session ? { authed: true, uid: Session.Uid } : { authed: false });
}

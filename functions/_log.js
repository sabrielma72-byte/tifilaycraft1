export const log = (env, user, action) =>
  env.DB.prepare('INSERT INTO admin_log (username, action) VALUES (?, ?)').bind(user.username, action).run();

export interface Notif {
  id: string;
  app: string;
  appId: string;
  title: string;
  body: string;
  time: string;
}

export const NOTIFS: Notif[] = [];

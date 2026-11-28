import { GeneralInfo } from '../types/bulletin';

/**
 * DEFAULT COMMUNITY & VENUE INFORMATION
 * =====================================
 * Edit the values below to update the fixed church, Mass schedule, priest names,
 * LinkTree URL, and contact details that appear by default whenever the bulletin
 * generator loads or resets to defaults.
 *
 * Guidelines for editing:
 * - Keep each value wrapped in single quotes ('...'). If a value itself needs an
 *   apostrophe, use double quotes ("...") around it.
 * - Changing `linkTreeUrl` automatically updates both the Page 2 QR code and the
 *   "Scan our LinkTree QR Code" link.
 * - Save the file after editing; Vite will reload the app automatically in dev mode.
 *
 * Fields:
 * - venueName:         Name of the church shown in the General Information box (Page 1)
 * - venueStreet:       Street or neighbourhood shown beneath the venue name (Page 1)
 * - massTiming:        Sunday Extraordinary Form Mass time (Page 1)
 * - rosaryTiming:      Pre-Mass Rosary time (Page 1)
 * - confessionsTiming: Confessions start time (Page 1)
 * - priests:           Celebrants / chaplains listed under "Our Priests:" (Page 2)
 * - footerNotice:      Bottom notice at the foot of Page 2 (e.g. Mass intentions note)
 * - linkTreeUrl:       Destination URL encoded into the Page 2 QR code and LinkTree icon
 * - email:             Community email address for the Page 2 envelope icon
 */
export const DEFAULT_GENERAL_INFO: GeneralInfo = {
  venueName: 'Church of St. Joseph',
  venueStreet: 'Victoria Street',
  massTiming: '2:00 pm',
  rosaryTiming: '1:30 pm',
  confessionsTiming: '1:30 pm',
  priests: 'Father Augustine Tay, Father Ferdinand Purnomo, O.C.D.',
  footerNotice: 'All are welcome to write their Mass intentions at the Welcome Desk.',
  linkTreeUrl: 'https://linktr.ee/efmasscommunitysingapore',
  email: 'SingaporeEFministries@gmail.com',
};

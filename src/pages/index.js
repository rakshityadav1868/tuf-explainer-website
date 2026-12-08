/* ---------------------------------------------------------------
   The book's table of contents.

   Page 1 is the overview, with one button per example. Pages 2-6 are
   those five examples told with Joe and Mary (sign and un-sign,
   vacation, intern, someone leaves, a critical project). Someone
   leaves comes after the two delegation pages, since Joe delegates
   to Sam. Page 7,
   How the repository works, opens the part that runs without you:
   Timestamp (is it current), Root (who is trusted at the top) and
   Snapshot (does it all belong together). The back page links to
   the real specification and code.

   To add another page: write src/animation/scenes/sceneX.js and
   src/pages/pageX.js, then insert it here. Nothing else in the app
   needs to know how many pages there are.
   --------------------------------------------------------------- */

import pageOverview from './page-overview.js';
import pageSign from './page-sign.js';
import pageVacation from './page-vacation.js';
import pageIntern from './page-intern.js';
import pageLeaves from './page-leaves.js';
import pageThreshold from './page-threshold.js';
import pageTimestamp from './page-timestamp.js';
import pageSnapshot from './page-snapshot.js';
import pageHowItWorks from './page-howitworks.js';
import pageRoot from './page-root.js';
import pageBack from './page-back.js';

export const pages = [pageOverview, pageSign, pageVacation, pageIntern, pageLeaves, pageThreshold, pageHowItWorks, pageTimestamp, pageRoot, pageSnapshot, pageBack];

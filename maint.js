/* Edgewood Volunteer Hub – maintenance switch (Dec 17, 2026).
 * false = normal. true, or a short message like 'Back by 3:00 PM.', = everyone sees the "getting an upgrade" page instead of the Hub.
 * Loaded fresh on every page open (never cached). Admins can still get in with ?maint=skip (that tab only).
 * Flip it with tools/maintenance.sh on|off, or edit this one line in the Pages repo on github.com. */
window.HUB_MAINT = "Back in about 30 minutes.";

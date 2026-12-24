(function () {
    var appStoreUrl = "https://apps.apple.com/us/app/flavr-recipes-meal-planning/id6756181978";
    var supabaseUrl = "https://xmdcsandpneuqkxrarzm.supabase.co";
    var supabasePublicKey = "sb_publishable_oyDN9wvcAAbwsIirWsbxBA_iPzMFcPw";

    function buildPath(rootPath, target) {
        if (!rootPath || rootPath === ".") {
            return target;
        }
        return rootPath + "/" + target;
    }

    var rootPath = document.body.getAttribute("data-root-path") || ".";
    var homePath = buildPath(rootPath, "index.html");
    var privacyPath = buildPath(rootPath, "legal/privacy-policy.html");
    var termsPath = buildPath(rootPath, "legal/terms-of-use.html");
    var supportPath = buildPath(rootPath, "support.html");

    var headerTarget = document.querySelector("[data-shared-header]");
    if (headerTarget) {
        headerTarget.insertAdjacentHTML(
            "beforebegin",
            '<aside id="flavr-announcement" hidden role="region" aria-label="Flavr announcement" aria-live="polite">' +
                '<strong id="flavr-announcement-title"></strong>' +
                '<span id="flavr-announcement-message"></span>' +
                '<code id="flavr-announcement-promo" hidden></code>' +
                '<button id="flavr-announcement-close" type="button" aria-label="Dismiss announcement">&times;</button>' +
            '</aside>'
        );
        headerTarget.innerHTML =
            '<header>' +
                '<nav>' +
                    '<a href="' + homePath + '" class="logo-container">' +
                        '<div class="logo">Flavr</div>' +
                        '<div class="logo-tagline">Discover. Cook. Grow.</div>' +
                    '</a>' +
                    '<ul class="nav-links">' +
                        '<li><a href="' + homePath + '#what-is-flavr">What Is Flavr?</a></li>' +
                        '<li><a href="' + homePath + '#why">Why It\'s Different</a></li>' +
                        '<li><a href="' + homePath + '#features">Features</a></li>' +
                        '<li><a href="' + homePath + '#about">About</a></li>' +
                        '<li><a href="' + homePath + '#plans">Pricing</a></li>' +
                    '</ul>' +
                    '<a class="nav-cta" href="' + homePath + '#early-access">Download Free</a>' +
                '</nav>' +
            '</header>';

        var navigationHeader = headerTarget.querySelector("header");
        var mobileNavigation = window.matchMedia("(max-width: 768px)");
        var lastScrollY = window.scrollY;
        var scrollFramePending = false;
        var anchorNavigationTimeout = null;

        function finishAnchorNavigation() {
            document.documentElement.classList.remove("nav-anchor-scroll");
            if (anchorNavigationTimeout !== null) {
                window.clearTimeout(anchorNavigationTimeout);
                anchorNavigationTimeout = null;
            }
            lastScrollY = Math.max(0, window.scrollY);
        }

        function scheduleAnchorNavigationFinish() {
            if (anchorNavigationTimeout !== null) {
                window.clearTimeout(anchorNavigationTimeout);
            }
            anchorNavigationTimeout = window.setTimeout(finishAnchorNavigation, 200);
        }

        navigationHeader.addEventListener("click", function (event) {
            var link = event.target.closest(".nav-links a, .nav-cta");
            if (!link || !link.hash || !mobileNavigation.matches ||
                event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }

            var targetUrl = new URL(link.href, window.location.href);
            if (targetUrl.pathname !== window.location.pathname || !targetUrl.hash) {
                return;
            }

            document.documentElement.classList.add("nav-anchor-scroll");
            scheduleAnchorNavigationFinish();
        });

        function updateNavigationOnScroll() {
            if (scrollFramePending) {
                return;
            }
            scrollFramePending = true;
            window.requestAnimationFrame(function () {
                var currentScrollY = Math.max(0, window.scrollY);
                if (document.documentElement.classList.contains("nav-anchor-scroll")) {
                    scheduleAnchorNavigationFinish();
                }
                if (!mobileNavigation.matches || currentScrollY <= 20) {
                    navigationHeader.classList.remove("header-hidden");
                } else if (currentScrollY > lastScrollY + 8) {
                    navigationHeader.classList.add("header-hidden");
                } else if (currentScrollY < lastScrollY - 8) {
                    navigationHeader.classList.remove("header-hidden");
                }
                lastScrollY = currentScrollY;
                scrollFramePending = false;
            });
        }

        window.addEventListener("scroll", updateNavigationOnScroll, { passive: true });
        window.addEventListener("resize", updateNavigationOnScroll);
        window.addEventListener("scrollend", finishAnchorNavigation);

        var announcementBanner = document.getElementById("flavr-announcement");
        var announcementDismissedKey = "flavr-dismissed-announcement";
        var activeAnnouncements = [];

        function updateAnnouncementOffset() {
            var height = announcementBanner.hidden ? 0 : announcementBanner.offsetHeight;
            document.documentElement.style.setProperty("--flavr-announcement-height", height + "px");
        }

        function getDismissedAnnouncementIds() {
            try {
                var stored = window.localStorage.getItem(announcementDismissedKey);
                if (!stored) {
                    return [];
                }
                try {
                    var parsed = JSON.parse(stored);
                    if (Array.isArray(parsed)) {
                        return parsed.filter(function (id) { return typeof id === "string"; });
                    }
                    return typeof parsed === "string" ? [parsed] : [];
                } catch (_error) {
                    return [stored];
                }
            } catch (error) {
                console.error("Could not read dismissed announcement:", error);
                return [];
            }
        }

        var dismissedAnnouncementIds = getDismissedAnnouncementIds();

        function renderAnnouncementBanner() {
            var now = Date.now();
            var announcement = activeAnnouncements.find(function (item) {
                return !dismissedAnnouncementIds.includes(String(item.id)) &&
                    Date.parse(item.starts_at) <= now &&
                    now < Date.parse(item.ends_at);
            });
            if (!announcement) {
                announcementBanner.hidden = true;
                delete announcementBanner.dataset.announcementId;
                updateAnnouncementOffset();
                return;
            }

            announcementBanner.dataset.announcementId = announcement.id;
            document.getElementById("flavr-announcement-title").textContent = announcement.title || "";
            document.getElementById("flavr-announcement-message").textContent = announcement.message || "";
            var promo = document.getElementById("flavr-announcement-promo");
            promo.textContent = announcement.promo_code ? "Code: " + announcement.promo_code : "";
            promo.hidden = !announcement.promo_code;
            announcementBanner.hidden = false;
            updateAnnouncementOffset();
        }

        document.getElementById("flavr-announcement-close").addEventListener("click", function () {
            try {
                var announcementId = announcementBanner.dataset.announcementId;
                if (announcementId && !dismissedAnnouncementIds.includes(announcementId)) {
                    dismissedAnnouncementIds.push(announcementId);
                    window.localStorage.setItem(announcementDismissedKey, JSON.stringify(dismissedAnnouncementIds));
                }
            } catch (error) {
                console.error("Could not save dismissed announcement:", error);
            }
            renderAnnouncementBanner();
        });

        window.addEventListener("resize", updateAnnouncementOffset);

        function refreshAnnouncements() {
            var now = new Date().toISOString();
            var announcementParams = new URLSearchParams({
                select: "id,title,message,promo_code,target_platforms,starts_at,ends_at",
                status: "eq.published",
                target_platforms: "cs.{web}",
                starts_at: "lte." + now,
                ends_at: "gt." + now,
                order: "starts_at.desc"
            });

            fetch(supabaseUrl + "/rest/v1/announcement_versions?" + announcementParams.toString(), {
                headers: {
                    apikey: supabasePublicKey,
                    Authorization: "Bearer " + supabasePublicKey,
                    "Accept-Profile": "public"
                }
            })
                .then(function (response) {
                    if (!response.ok) {
                        throw new Error("Announcement request failed (" + response.status + ")");
                    }
                    return response.json();
                })
                .then(function (rows) {
                    if (!Array.isArray(rows)) {
                        throw new Error("Invalid announcements response");
                    }
                    activeAnnouncements = rows;
                    renderAnnouncementBanner();
                })
                .catch(function (error) {
                    console.error("Could not load website announcement:", error);
                    renderAnnouncementBanner();
                });
        }

        refreshAnnouncements();
        window.setInterval(function () {
            renderAnnouncementBanner();
            refreshAnnouncements();
        }, 60000);
    }

    var footerTarget = document.querySelector("[data-shared-footer]");
    if (footerTarget) {
        footerTarget.innerHTML =
            '<footer>' +
                '<p class="footer-links">' +
                    '<a href="' + privacyPath + '">Privacy Policy</a> | ' +
                    '<a href="' + termsPath + '">Terms of Use</a> | ' +
                    '<a href="' + supportPath + '">Support</a>' +
                '</p>' +
                '<p class="footer-copy">&copy; ' + new Date().getFullYear() + ' Flavr, LLC. All rights reserved.</p>' +
            '</footer>';
    }
    // Email address protection — assembles mailto links at runtime so raw HTML never contains a harvestable address
    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('span[data-eu][data-ed]').forEach(function (span) {
            var email = span.getAttribute('data-eu') + '@' + span.getAttribute('data-ed');
            var a = document.createElement('a');
            a.href = 'mailto:' + email;
            a.textContent = email;
            a.className = 'content-link';
            span.replaceWith(a);
        });
    });
})();

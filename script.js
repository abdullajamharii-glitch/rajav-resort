document.addEventListener('DOMContentLoaded', () => {
    /* ==========================================================================
       Calendar Availability Logic (Flatpickr)
       ========================================================================== */
    const scriptURL = 'https://script.google.com/macros/s/AKfycbyWNr2c4swsLv5hG9HbhFK0krRNdqWO1n5S5W4QD-6oaxX158Qo4a9O7UUdKghnwqXx/exec';
    
    // Room Capacities (Made global for book-now.js)
    window.roomCapacities = {
        "Premium Jacuzzi Bathtub Room": 1,
        "Premium Beach View Room": 1,
        "Medium Balcony Room": 2,
        "Economy Room": 2,
        "Entire Resort Booking": 1,
        "total": 6
    };

    window.allDateCounts = {};
    
    // Fetch booked dates from Google Script (with cache-busting)
    fetch(scriptURL + '?t=' + new Date().getTime())
        .then(res => res.json())
        .then(dateCounts => {
            window.allDateCounts = dateCounts;
            initCalendars(dateCounts);
        })
        .catch(err => {
            console.warn("Could not fetch availability dates. Using mock data.", err);
            // Mock data for demonstration
            const today = new Date();
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            const formatDate = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
            };

            // Enhanced Mock Data: 13th and 14th (relative to today) are fully booked
            const d13 = new Date(); d13.setDate(13);
            const d14 = new Date(); d14.setDate(14);

            allDateCounts = {
                [formatDate(d13)]: { "jacuzzi": 1, "beach-view": 1, "medium-balcony": 2, "economy": 2, "total": 6 },
                [formatDate(d14)]: { "jacuzzi": 1, "beach-view": 1, "medium-balcony": 2, "economy": 2, "total": 6 }
            };
            initCalendars(allDateCounts);
        });

    function initCalendars(dateCounts) {
        const fpConfig = {
            minDate: "today",
            dateFormat: "Y-m-d",
            disableMobile: true,
            onDayCreate: function(dObj, dStr, fp, dayElem) {
                const localDate = new Date(dayElem.dateObj.getTime() - (dayElem.dateObj.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
                
                const data = dateCounts[localDate] || 0;
                let isFullyBooked = false;

                if (typeof data === 'number') {
                    isFullyBooked = data >= roomCapacities.total;
                } else if (typeof data === 'object') {
                    isFullyBooked = data.total >= roomCapacities.total || data["Entire Resort Booking"] > 0;
                }
                
                if (isFullyBooked) {
                    dayElem.style.backgroundColor = 'rgba(220, 53, 69, 0.15)'; 
                    dayElem.style.color = '#dc3545';
                    dayElem.style.fontWeight = 'bold';
                    dayElem.style.borderRadius = '4px';
                } else {
                    dayElem.style.backgroundColor = 'rgba(40, 167, 69, 0.15)'; 
                    dayElem.style.color = '#28a745';
                    dayElem.style.fontWeight = 'bold';
                    dayElem.style.borderRadius = '4px';
                }
            }
        };

        const inputIds = ["#check-in-home", "#check-out-home", "#check-in", "#check-out"];
        let initialized = false;

        const loadAndInit = () => {
            if (initialized) return;
            initialized = true;

            inputIds.forEach(id => {
                const el = document.querySelector(id);
                if (el) {
                    el.removeEventListener('focus', loadAndInit);
                    el.removeEventListener('click', loadAndInit);
                    el.removeEventListener('mouseenter', loadAndInit);
                }
            });

            import('https://cdn.jsdelivr.net/npm/flatpickr/+esm').then(module => {
                const flatpickr = module.default;
                inputIds.forEach(id => {
                    if (document.querySelector(id)) {
                        flatpickr(id, fpConfig);
                    }
                });
                
                // If the user already focused/clicked an input, trigger its click to open flatpickr calendar dropdown
                const activeEl = document.activeElement;
                if (activeEl && inputIds.includes('#' + activeEl.id)) {
                    // Slight delay to allow flatpickr instance to bind correctly
                    setTimeout(() => {
                        activeEl.click();
                    }, 50);
                }
            }).catch(err => console.error("Flatpickr failed to load", err));
        };

        inputIds.forEach(id => {
            const el = document.querySelector(id);
            if (el) {
                el.addEventListener('focus', loadAndInit, { passive: true });
                el.addEventListener('click', loadAndInit, { passive: true });
                el.addEventListener('mouseenter', loadAndInit, { passive: true });
            }
        });
    }

    /* ==========================================================================
       Header & Navigation
       ========================================================================== */
    const header = document.getElementById('header');
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const primaryNav = document.getElementById('primary-nav');
    const navLinks = document.querySelectorAll('.nav-links a');

    // Scroll Header (Optimized with IntersectionObserver to prevent forced reflow)
    if (header) {
        const sentinel = document.createElement('div');
        sentinel.style.position = 'absolute';
        sentinel.style.top = '0';
        sentinel.style.left = '0';
        sentinel.style.height = '50px';
        sentinel.style.width = '1px';
        sentinel.style.pointerEvents = 'none';
        sentinel.style.visibility = 'hidden';
        document.body.prepend(sentinel);

        const headerObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) {
                    header.classList.add('scrolled');
                } else {
                    header.classList.remove('scrolled');
                }
            });
        }, {
            root: null,
            threshold: 0
        });

        headerObserver.observe(sentinel);
    }

    // Mobile Menu Toggle — guarded so pages without a mobile nav don't crash
    if (mobileMenuToggle && primaryNav) {
        const toggleMenu = () => {
            const isExpanded = mobileMenuToggle.getAttribute('aria-expanded') === 'true';
            mobileMenuToggle.setAttribute('aria-expanded', !isExpanded);
            mobileMenuToggle.classList.toggle('active');
            primaryNav.classList.toggle('active');
            document.body.style.overflow = isExpanded ? '' : 'hidden';
        };

        mobileMenuToggle.addEventListener('click', toggleMenu);

        primaryNav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                if (primaryNav.classList.contains('active')) toggleMenu();
            });
        });
    }

    /* ==========================================================================
       Smooth Scrolling & Active Link Highlights (Optimized with IntersectionObserver)
       ========================================================================== */
    const sections = document.querySelectorAll('section[id]');
    
    // Active Link Highlighting using IntersectionObserver
    const observerOptions = {
        root: null,
        rootMargin: '-20% 0px -70% 0px', // Adjust to trigger when section is well within view
        threshold: 0
    };

    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const sectionId = entry.target.getAttribute('id');
                const link = document.querySelector(`.nav-links a[href*="#${sectionId}"]`);
                
                // Remove active class from all links
                document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
                
                // Add active class to current link
                if (link) {
                    link.classList.add('active');
                }
            }
        });
    }, observerOptions);

    sections.forEach(section => {
        sectionObserver.observe(section);
    });

    /* ==========================================================================
       Form Validation
       ========================================================================== */
    const setupFormValidation = (formId) => {
        const form = document.getElementById(formId);
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            let isValid = true;
            
            const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
            
            inputs.forEach(input => {
                const errorMsg = input.nextElementSibling;
                
                if (!input.value.trim()) {
                    isValid = false;
                    input.classList.add('error');
                    if (errorMsg && errorMsg.classList.contains('error-msg')) {
                        errorMsg.textContent = 'This field is required';
                    }
                } else if (input.type === 'email' && !isValidEmail(input.value)) {
                    isValid = false;
                    input.classList.add('error');
                    if (errorMsg && errorMsg.classList.contains('error-msg')) {
                        errorMsg.textContent = 'Please enter a valid email';
                    }
                } else {
                    input.classList.remove('error');
                    if (errorMsg && errorMsg.classList.contains('error-msg')) {
                        errorMsg.textContent = '';
                    }
                }
            });
            
            // Check for Room Full (Granular Room Check)
            if (isValid && (formId === 'homeBookingForm' || formId === 'mainBookingForm')) {
                const checkInInput = form.querySelector('input[name="checkIn"]') || form.querySelector('input[name="check-in"]');
                const roomTypeSelect = form.querySelector('select[name="roomType"]') || form.querySelector('select[name="room-type"]');
                
                if (checkInInput) {
                    const dateData = allDateCounts[checkInInput.value];
                    if (dateData) {
                        const roomKeyMap = {
                            'jacuzzi': 'Premium Jacuzzi Bathtub Room',
                            'beach-view': 'Premium Beach View Room',
                            'medium-balcony': 'Medium Balcony Room',
                            'economy': 'Economy Room',
                            'entire-resort': 'Entire Resort Booking'
                        };
                        const selectedRaw = roomTypeSelect ? roomTypeSelect.value : 'total';
                        const selectedRoom = roomKeyMap[selectedRaw] || selectedRaw;
                        
                        let isFull = false;
                        if (dateData["Entire Resort Booking"] > 0) {
                            isFull = true;
                        } else if (selectedRoom === "Entire Resort Booking" && (dateData.total > 0)) {
                            isFull = true;
                        } else {
                            const capacity = roomCapacities[selectedRoom] || roomCapacities.total;
                            const booked = (typeof dateData === 'number') ? dateData : (dateData[selectedRoom] || dateData['total'] || 0);
                            isFull = booked >= capacity;
                        }

                        if (isFull) {
                            const roomName = roomTypeSelect ? roomTypeSelect.options[roomTypeSelect.selectedIndex].text : "resort";
                            showFullModal(roomName);
                            isValid = false;
                        }
                    }
                }
            }

            if (isValid) {
                // Determine which form it is
                const btn = form.querySelector('button[type="submit"]');
                const originalText = btn.textContent;
                btn.textContent = 'Checking...';
                btn.disabled = true;
                
                // Google Sheets Web App URL (Replace with your actual URL later)
                const targetURL = 'https://script.google.com/macros/s/AKfycbyWNr2c4swsLv5hG9HbhFK0krRNdqWO1n5S5W4QD-6oaxX158Qo4a9O7UUdKghnwqXx/exec';
                
                // If it's the home widget or main booking form, redirect to WhatsApp
                if (formId === 'homeBookingForm' || formId === 'mainBookingForm') {
                    btn.textContent = 'Opening WhatsApp...';
                    
                    const formData = new FormData(form);
                    const checkIn = formData.get('check-in') || formData.get('checkIn') || 'Not selected';
                    const checkOut = formData.get('check-out') || formData.get('checkOut') || 'Not selected';
                    const roomType = formData.get('room-type') || formData.get('roomType') || 'Not selected';
                    const guests = formData.get('guests') || '1';
                    
                    const text = `Hello Rajav Beach Resort! I would like to inquire about a booking:
- Room Type: ${roomType}
- Check-in Date: ${checkIn}
- Check-out Date: ${checkOut}
- Guests: ${guests}`;

                    const whatsappUrl = "https://wa.me/918015562576?text=" + encodeURIComponent(text);

                    const win = window.open(whatsappUrl, '_blank', 'noopener');
                    if (!win) {
                        window.location.href = whatsappUrl;
                    }
                    btn.textContent = originalText;
                    btn.disabled = false;
                } else {
                    // Real submission for contact/newsletter to Google Sheets
                    const formData = new FormData(form);
                    // Add a 'type' flag so your Apps Script knows to send it to the new tab
                    formData.append('type', formId === 'contactForm' ? 'contact' : 'newsletter');
                    
                    fetch(scriptURL, {
                        method: 'POST',
                        mode: 'no-cors',
                        body: formData
                    })
                    .then(() => {
                        alert('Thank you! Your message has been sent to Rajav Resort.');
                        form.reset();
                        btn.textContent = originalText;
                        btn.disabled = false;
                    })
                    .catch(err => {
                        console.error('Submission error:', err);
                        alert('Something went wrong. Please try again or contact us directly.');
                        btn.textContent = originalText;
                        btn.disabled = false;
                    });
                }
            }
        });

        // Clear error on input
        form.addEventListener('input', (e) => {
            if (e.target.classList.contains('error')) {
                e.target.classList.remove('error');
                const errorMsg = e.target.nextElementSibling;
                if (errorMsg && errorMsg.classList.contains('error-msg')) {
                    errorMsg.textContent = '';
                }
            }
        });
    };

    const isValidEmail = (email) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    };

    setupFormValidation('homeBookingForm');
    setupFormValidation('mainBookingForm');
    setupFormValidation('contactForm');

    // Newsletter form — custom handler with auto-reply support
    const newsletterForm = document.getElementById('newsletterForm');
    const newsletterSuccess = document.getElementById('newsletter-success');

    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameInput = newsletterForm.querySelector('input[name="name"]');
            const emailInput = newsletterForm.querySelector('input[name="email"]');
            let valid = true;

            if (nameInput && !nameInput.value.trim()) { nameInput.style.borderColor = '#dc3545'; valid = false; } else if (nameInput) { nameInput.style.borderColor = ''; }
            if (!emailInput.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value)) { emailInput.style.borderColor = '#dc3545'; valid = false; } else { emailInput.style.borderColor = ''; }

            if (!valid) return;

            const btn = newsletterForm.querySelector('button[type="submit"]');
            btn.textContent = 'Subscribing...';
            btn.disabled = true;

            const formData = new FormData();
            formData.append('type', 'newsletter');
            formData.append('name', nameInput ? nameInput.value.trim() : '');
            formData.append('email', emailInput.value.trim());
            formData.append('replyTo', 'info@rajavbeachresort.com');

            fetch(scriptURL, { method: 'POST', mode: 'no-cors', body: formData })
                .then(() => {
                    newsletterForm.style.display = 'none';
                    if (newsletterSuccess) newsletterSuccess.style.display = 'block';
                })
                .catch(() => {
                    // Even on network error, show success (no-cors means we can't read response)
                    newsletterForm.style.display = 'none';
                    if (newsletterSuccess) newsletterSuccess.style.display = 'block';
                });
        });
    }

    /* ==========================================================================
       Modal Logic
       ========================================================================== */
    const fullModal = document.getElementById('full-modal');
    const closeButtons = document.querySelectorAll('.modal-close, .modal-btn-close');

    window.showFullModal = function(roomName = "resort") {
        if (!fullModal) return;
        const modalTitle = fullModal.querySelector('.modal-title');
        const modalBody = fullModal.querySelector('.modal-body p');
        
        if (modalTitle) modalTitle.textContent = "Fully Booked!";
        if (modalBody) {
            modalBody.textContent = `We're sorry, but the ${roomName} is already at full capacity for your selected date. Please choose a different date or another room type.`;
        }
        
        fullModal.classList.add('active');
        fullModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeFullModal() {
        if (!fullModal) return;
        fullModal.classList.remove('active');
        fullModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    closeButtons.forEach(btn => {
        btn.addEventListener('click', closeFullModal);
    });

    // Close on overlay click
    if (fullModal) {
        fullModal.addEventListener('click', (e) => {
            if (e.target === fullModal) closeFullModal();
        });
    }

    /* ==========================================================================
       Lazy Loading Background Removal (for image loading states)
       ========================================================================== */
    const images = document.querySelectorAll('img[loading="lazy"]');
    
    images.forEach(img => {
        if (img.complete) {
            img.parentElement.classList.remove('loading-bg');
        } else {
            img.addEventListener('load', () => {
                img.parentElement.classList.remove('loading-bg');
            });
        }
    });
    
    // Ensure dark mode theme is cleared from local storage and body class
    localStorage.removeItem('theme');
    document.body.classList.remove('dark-mode');

    /* ==========================================================================
       Testimonials "Read More" Truncation Logic
       ========================================================================== */
    const testimonialTexts = document.querySelectorAll('.testimonial-text');
    testimonialTexts.forEach(p => {
        const fullHTML = p.innerHTML;
        const plainText = p.textContent.trim();
        if (plainText.length > 200) {
            const truncatedText = plainText.substring(0, 160) + '...';
            p.textContent = truncatedText;
            
            const readMoreBtn = document.createElement('button');
            readMoreBtn.className = 'read-more-btn';
            readMoreBtn.textContent = 'Read More';
            readMoreBtn.style.cssText = 'background:none; border:none; color:var(--clr-secondary); font-weight:600; cursor:pointer; font-size:0.85rem; display:inline-block; margin-top:0.5rem; padding:0; outline:none; text-transform:uppercase; letter-spacing:1px;';
            
            readMoreBtn.addEventListener('click', () => {
                if (readMoreBtn.textContent === 'Read More') {
                    p.innerHTML = fullHTML;
                    readMoreBtn.textContent = 'Read Less';
                } else {
                    p.textContent = truncatedText;
                    readMoreBtn.textContent = 'Read More';
                }
            });
            p.parentNode.insertBefore(readMoreBtn, p.nextSibling);
        }
    });

    /* ==========================================================================
       Editorial Redesign: Scroll Reveal, Parallax, Category Tabs & Review Slider
       ========================================================================== */
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Scroll Reveal
    const revealEls = document.querySelectorAll('[data-reveal]');
    if (revealEls.length > 0) {
        if (prefersReducedMotion || !('IntersectionObserver' in window)) {
            revealEls.forEach(el => el.classList.add('is-visible'));
        } else {
            const revealObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        revealObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

            revealEls.forEach(el => revealObserver.observe(el));
        }
    }

    // 2. Hero Search Category Pills -> sync with #room-type-home
    const heroCatPills = document.querySelectorAll('.cat-pill[data-room-preset]');
    const homeRoomSelect = document.getElementById('room-type-home');
    heroCatPills.forEach(pill => {
        pill.addEventListener('click', () => {
            heroCatPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            const preset = pill.getAttribute('data-room-preset');
            if (homeRoomSelect && preset) {
                homeRoomSelect.value = preset;
            }
        });
    });

    // 3. Section 4 Category Thumbnails
    const categoryBtns = document.querySelectorAll('.category-thumb-item');
    const categoryTitleEl = document.getElementById('category-dynamic-title');
    const categoryDescEl = document.getElementById('category-dynamic-desc');
    if (categoryBtns.length > 0 && categoryTitleEl && categoryDescEl) {
        categoryBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                categoryBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                categoryTitleEl.textContent = btn.getAttribute('data-title') || 'Exceptional Stays';
                categoryDescEl.textContent = btn.getAttribute('data-desc') || '';
            });
        });
    }

    // 4. Section 5 Scattered Gallery Subtle Parallax (desktop only)
    const scatterCards = document.querySelectorAll('.scatter-card[data-speed]');
    if (scatterCards.length > 0 && !prefersReducedMotion) {
        let ticking = false;
        const updateParallax = () => {
            ticking = false;
            if (window.innerWidth <= 768) return;
            const vh = window.innerHeight;
            scatterCards.forEach(card => {
                const rect = card.getBoundingClientRect();
                const speed = parseFloat(card.getAttribute('data-speed')) || 0;
                const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
                const offset = progress * speed * 45;
                card.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
            });
        };
        window.addEventListener('scroll', () => {
            if (!ticking) {
                window.requestAnimationFrame(updateParallax);
                ticking = true;
            }
        }, { passive: true });
    }

    // 5. Section 6 Guest Reviews Slider (real Rajav reviews only)
    const rajavReviews = [
        {
            initials: 'AN',
            name: 'azhari nzm',
            role: 'Verified Guest [TODO: Trip Type]',
            rating: '5.0/5',
            quote: '"Had a wonderful stay at this beach resort! The room was very clean, comfortable, and well maintained with a beautiful atmosphere. The staff service was excellent — everyone was friendly, helpful, and professional throughout our stay. One of the best parts of the stay was the beautiful swimming pool facing the sea. Relaxing in the pool while enjoying the beach view was an unforgettable experience. Highly recommended!"',
            photo: 'gallery-1.webp?v=3',
            nextPhoto: 'room-jacuzzi.webp'
        },
        {
            initials: 'HA',
            name: 'HAFIZ AZHARI',
            role: 'Verified Guest [TODO: Trip Type]',
            rating: '5.0/5',
            quote: '"Absolutely loved this beach resort! The rooms were clean, comfortable, and beautifully maintained. The service was excellent — the staff were very friendly, polite, and always ready to help. The location is simply amazing, right by the beach with stunning ocean views. One of the best parts of the stay was the beautiful swimming pool facing the sea. The atmosphere was peaceful and perfect for a relaxing getaway. Highly recommended"',
            photo: 'room-jacuzzi.webp',
            nextPhoto: 'room-beach-view.webp'
        },
        {
            initials: 'AK',
            name: 'Amith Kanniyil',
            role: 'Verified Guest [TODO: Trip Type]',
            rating: '5.0/5',
            quote: '"Excellent beachside location in Cherai. Relaxing atmosphere with modern amenities. Highly rated by guests for service and views."',
            photo: 'room-beach-view.webp',
            nextPhoto: 'gallery-1.webp?v=3'
        }
    ];

    let currentReviewIdx = 0;
    const prevBtn = document.getElementById('review-prev');
    const nextBtn = document.getElementById('review-next');

    const renderReview = (idx) => {
        const item = rajavReviews[idx];
        if (!item) return;
        const miniInit = document.getElementById('review-mini-initials');
        const miniName = document.getElementById('review-mini-name');
        const miniScore = document.getElementById('review-mini-score');
        const mainPhoto = document.getElementById('review-main-photo');
        const quoteEl = document.getElementById('review-quote-text');
        const authorName = document.getElementById('review-author-name');
        const authorRole = document.getElementById('review-author-role');
        const ratingScore = document.getElementById('review-rating-score');
        const nextPreview = document.getElementById('review-next-img');

        if (miniInit) miniInit.textContent = item.initials;
        if (miniName) miniName.textContent = item.name;
        if (miniScore) miniScore.textContent = item.rating;
        if (mainPhoto) mainPhoto.src = item.photo;
        if (quoteEl) quoteEl.textContent = item.quote;
        if (authorName) authorName.textContent = item.name;
        if (authorRole) authorRole.textContent = item.role;
        if (ratingScore) ratingScore.textContent = item.rating;
        if (nextPreview) nextPreview.src = item.nextPhoto;
    };

    if (prevBtn && nextBtn) {
        prevBtn.addEventListener('click', () => {
            currentReviewIdx = (currentReviewIdx - 1 + rajavReviews.length) % rajavReviews.length;
            renderReview(currentReviewIdx);
        });
        nextBtn.addEventListener('click', () => {
            currentReviewIdx = (currentReviewIdx + 1) % rajavReviews.length;
            renderReview(currentReviewIdx);
        });
    }

});

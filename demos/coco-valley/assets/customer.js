/**
 * Coco Valley Richnez Waterpark — Customer Portal & Online Booking Engine
 */

const CustomerApp = {
    currentCustomer: (typeof window !== 'undefined' && window.COCO_LOGGED_IN_CUSTOMER) ? window.COCO_LOGGED_IN_CUSTOMER : null,
    pendingBookingAfterAuth: false,
    savedPassType: null,
    currentStep: 1,
    facilityAvailability: (typeof window !== 'undefined' && window.COCO_INITIAL_AVAILABILITY) ? window.COCO_INITIAL_AVAILABILITY : null,
    availabilityCache: {},
    availabilityLoading: false,
    bookingData: {
        arrival_date: new Date().toISOString().split('T')[0],
        shift: 'day', // 'day' (7am-5pm) or 'night' (7pm-5am)
        category: 'entrance', // 'entrance' | 'cottage' | 'room'
        selected_cottage: '',
        selected_room: '',
        room_duration: '10hrs', // '10hrs' | '22hrs'
        adult_qty: 0,
        senior_qty: 0,
        child_qty: 0,
        extra_person_qty: 0,
        addon_cottage: '',
        guest_name: '',
        contact_number: '',
        email: '',
        notes: '',
        payment_method: 'Cash at Counter',
        amenity_type: 'Day Swim Pass (7:00 AM – 5:00 PM)',
        visit_time: '07:00 AM'
    },

    // Official Rate Catalogues directly from management price sheet
    cottagesList: [
        { id: 'small_cottage', name: 'Small Cottage', pax: 10, price: 1000, icon: '', img: 'assets/images/cottage_small_cottage.jpg?v=2', desc: 'Native nipa cottage with dining table and bench seating.' },
        { id: 'small_gazebo', name: 'Small Gazebo', pax: 15, price: 1200, icon: '', img: 'assets/images/cottage_small_gazebo.jpg?v=2', desc: 'Open-air poolside gazebo with elevated wooden deck.' },
        { id: 'valley', name: 'Valley Cottage', pax: 15, price: 1200, icon: '', img: 'assets/images/cottage_small_gazebo.jpg?v=2', desc: 'Shaded garden cottage near the lazy river.' },
        { id: 'big_gazebo', name: 'Big Gazebo', pax: 20, price: 1500, icon: '', img: 'assets/images/cottage_big_gazebo.jpg?v=2', desc: 'Spacious poolside pavilion for families and group gatherings.' },
        { id: 'big_lane', name: 'Big Lane', pax: 25, price: 1800, icon: '', img: 'assets/images/cottage_big_lane.jpg?v=2', desc: 'Poolside veranda with direct main pool access.' },
        { id: 'cavana', name: 'Cavana (VIP Cabana)', pax: 25, price: 2000, icon: '', img: 'assets/images/cottage_cavana.jpg?v=2', desc: 'Private VIP cabana with spacious lounging deck.' },
        { id: 'veranda_ac', name: 'Veranda (with AC)', pax: 25, price: 3500, icon: '', img: 'assets/images/cottage_veranda_ac.jpg?v=2', desc: 'Enclosed air-conditioned 2nd-floor lounge with panoramic pool view.' }
    ],

    roomsList: [
        { id: 'standard', name: 'Standard Room', pax: 2, maxPax: 2, price10hr: 2000, price22hr: 3500, freeEntrance: 2, icon: '', img: 'assets/images/cabanas.jpg', desc: 'Air-conditioned room with queen bed, private bath, and cable TV. Includes 2 free entrance passes.' },
        { id: 'family', name: 'Family Room', pax: 4, maxPax: 10, price10hr: 3500, price22hr: 5000, freeEntrance: 4, icon: '', img: 'assets/images/cabanas.jpg', desc: 'Air-conditioned suite with 2 double beds, private bath, and minibar. Includes 4 free entrance passes.' },
        { id: 'barkada', name: 'Barkada Room', pax: 12, maxPax: 20, price10hr: 12000, price22hr: 20000, freeEntrance: 12, icon: '', img: 'assets/images/cottage_veranda_ac.jpg?v=2', desc: 'Spacious air-conditioned group villa with private bath. Includes 12 free entrance passes.' }
    ],

    syncDynamicPricing(pricingData) {
        if (!pricingData) return;
        window.COCO_PRICING = pricingData;

        // Sync cottages list
        if (pricingData.cottages) {
            Object.keys(pricingData.cottages).forEach(k => {
                const c = pricingData.cottages[k];
                const match = this.cottagesList.find(item => item.id === k || item.name.toLowerCase().includes(c.name.toLowerCase()));
                if (match) {
                    match.price = parseFloat(c.price);
                    if (c.pax) match.pax = parseInt(c.pax);
                    if (c.image) match.img = c.image;
                }
            });
        }

        // Sync rooms list
        if (pricingData.rooms) {
            ['standard', 'family', 'barkada'].forEach(k => {
                const r = pricingData.rooms[k];
                if (r) {
                    const match = this.roomsList.find(item => item.id === k);
                    if (match) {
                        match.price10hr = parseFloat(r.price10hr);
                        match.price22hr = parseFloat(r.price22hr);
                        if (r.pax) match.pax = parseInt(r.pax);
                        if (r.maxPax) match.maxPax = parseInt(r.maxPax);
                        if (r.image) match.img = r.image;
                    }
                }
            });
        }
    },

    async fetchFacilityAvailability(forceDate = null, forceShift = null, forceRefresh = true) {
        const date = forceDate || this.bookingData.arrival_date || new Date().toISOString().split('T')[0];
        const shift = forceShift || this.bookingData.shift || 'day';
        const cacheKey = `${date}_${shift}`;

        if (!forceRefresh && this.availabilityCache[cacheKey]) {
            this.facilityAvailability = this.availabilityCache[cacheKey];
            if (this.currentStep === 1 || this.currentStep === 2) {
                this.renderBookingStep();
            }
            return this.facilityAvailability;
        }

        try {
            this.availabilityLoading = true;
            const res = await fetch(`api.php?action=get_facility_availability&date=${encodeURIComponent(date)}&shift=${encodeURIComponent(shift)}&_t=${Date.now()}`, {
                cache: 'no-store'
            });
            const json = await res.json();
            if (json && json.success && json.data) {
                this.facilityAvailability = json.data;
                this.availabilityCache[cacheKey] = json.data;
                if (this.currentStep === 1 || this.currentStep === 2) {
                    this.renderBookingStep();
                }
                return json.data;
            }
        } catch (e) {
            console.warn("Failed to load facility availability:", e);
        } finally {
            this.availabilityLoading = false;
        }
    },

    // Dynamic admission calculation based on date and changeable admin pricing / promos
    getEntranceRates(dateStr) {
        const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
        const day = d.getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
        const isWeekend = (day === 0 || day === 5 || day === 6);

        const cfg = (typeof window !== 'undefined' && window.COCO_PRICING) ? window.COCO_PRICING : null;
        const entrance = (cfg && cfg.entrance) ? cfg.entrance : { weekday_regular: 230, weekend_regular: 250, senior_discount_percent: 20, child_rate: 0 };
        const promo = (cfg && cfg.promo) ? cfg.promo : { enabled: false, weekday_rate: 150, weekend_rate: 180, is_currently_active: false };

        let isPromo = false;
        if (promo && promo.enabled) {
            if (promo.date_mode === 'always') {
                isPromo = true;
            } else if (promo.start_date && promo.end_date) {
                const pStart = new Date(promo.start_date + 'T00:00:00');
                const pEnd = new Date(promo.end_date + 'T23:59:59');
                isPromo = (d >= pStart && d <= pEnd);
            } else {
                isPromo = Boolean(promo.is_currently_active);
            }
        }

        const regularRate = isPromo ? (isWeekend ? parseFloat(promo.weekend_rate) : parseFloat(promo.weekday_rate)) : (isWeekend ? parseFloat(entrance.weekend_regular) : parseFloat(entrance.weekday_regular));
        const seniorPct = parseFloat(entrance.senior_discount_percent || 20);
        const seniorRate = Math.round(regularRate * (1 - (seniorPct / 100)));
        const childRate = parseFloat(entrance.child_rate || 0);

        const tierLabel = isWeekend ? (isPromo ? 'Promo Weekend / Holiday' : 'Weekend / Holiday') : (isPromo ? 'Promo Weekday (Mon–Thu)' : 'Weekday (Mon–Thu)');
        const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day];

        return { isWeekend, isPromo, regularRate, seniorRate, childRate, tierLabel, dayName };
    },

    // Rates Tab Switcher on customer.php
    switchRateCategory(category, btn) {
        document.querySelectorAll('.rate-tab-btn').forEach(b => {
            b.classList.remove('btn-primary', 'active');
            b.classList.add('btn-outline');
        });
        if (btn) {
            btn.classList.add('btn-primary', 'active');
            btn.classList.remove('btn-outline');
        }

        const sections = {
            entrance: document.getElementById('rateSectionEntrance'),
            cottages: document.getElementById('rateSectionCottages'),
            rooms: document.getElementById('rateSectionRooms'),
            corkages: document.getElementById('rateSectionCorkages')
        };

        if (category === 'all') {
            Object.values(sections).forEach(s => { if (s) s.style.display = 'block'; });
        } else {
            Object.keys(sections).forEach(key => {
                if (sections[key]) {
                    sections[key].style.display = (key === category) ? 'block' : 'none';
                }
            });
        }
    },

    updatePassSelection(val) {
        const str = String(val || '').toLowerCase();

        // Check if category is room
        if (str.includes('room') || str.includes('standard') || str.includes('family') || str.includes('barkada')) {
            this.bookingData.category = 'room';
            if (str.includes('family')) this.bookingData.selected_room = 'family';
            else if (str.includes('barkada')) this.bookingData.selected_room = 'barkada';
            else if (str.includes('standard')) this.bookingData.selected_room = 'standard';
            else this.bookingData.selected_room = '';
            this.bookingData.extra_person_qty = 0;
            this.updateAmenityTitle();
            return;
        }

        // Check if category is cottage
        if (str.includes('cottage') || str.includes('gazebo') || str.includes('valley') || str.includes('lane') || str.includes('cavana') || str.includes('veranda')) {
            this.bookingData.category = 'cottage';
            if (str.includes('small gazebo')) this.bookingData.selected_cottage = 'small_gazebo';
            else if (str.includes('valley')) this.bookingData.selected_cottage = 'valley';
            else if (str.includes('big gazebo')) this.bookingData.selected_cottage = 'big_gazebo';
            else if (str.includes('big lane')) this.bookingData.selected_cottage = 'big_lane';
            else if (str.includes('cavana')) this.bookingData.selected_cottage = 'cavana';
            else if (str.includes('veranda')) this.bookingData.selected_cottage = 'veranda_ac';
            else if (str.includes('small cottage')) this.bookingData.selected_cottage = 'small_cottage';
            else this.bookingData.selected_cottage = '';
            this.bookingData.addon_cottage = this.bookingData.selected_cottage;
            this.clampEntranceGuestsToCottageCapacity();
            this.updateAmenityTitle();
            return;
        }

        // Default: Entrance Passes
        this.bookingData.category = 'entrance';
        if (this.bookingData.addon_cottage === 'none') {
            this.bookingData.addon_cottage = '';
        }
        const isNight = str.includes('night') || str.includes('7:00') || str === 'night';
        this.bookingData.shift = isNight ? 'night' : 'day';
        this.bookingData.visit_time = isNight ? '07:00 PM' : '07:00 AM';
        this.updateAmenityTitle();
    },

    updateAmenityTitle() {
        const isNight = this.bookingData.shift === 'night';
        const shiftText = isNight ? 'Night 7:00 PM – 5:00 AM' : 'Day 7:00 AM – 5:00 PM';

        if (this.bookingData.category === 'entrance') {
            const cottageId = (this.bookingData.addon_cottage && this.bookingData.addon_cottage !== 'none') ? this.bookingData.addon_cottage : '';
            const cottage = cottageId ? this.cottagesList.find(c => c.id === cottageId) : null;
            const cottageText = cottage ? ` + ${cottage.name}` : '';
            this.bookingData.amenity_type = isNight
                ? `Night Swim Pass (7:00 PM – 5:00 AM)${cottageText}`
                : `Day Swim Pass (7:00 AM – 5:00 PM)${cottageText}`;
            this.bookingData.visit_time = isNight ? '07:00 PM' : '07:00 AM';
        } else if (this.bookingData.category === 'cottage') {
            const cottage = this.cottagesList.find(c => c.id === this.bookingData.selected_cottage);
            this.bookingData.amenity_type = cottage ? `${cottage.name} Rental (${shiftText})` : `Cottage Rental (${shiftText})`;
            this.bookingData.visit_time = isNight ? '07:00 PM' : '07:00 AM';
        } else if (this.bookingData.category === 'room') {
            const room = this.roomsList.find(r => r.id === this.bookingData.selected_room);
            const dur = this.bookingData.room_duration === '22hrs' ? '22hrs Overnight' : `10hrs (${shiftText})`;
            this.bookingData.amenity_type = room ? `${room.name} (${dur})` : `Room Accommodation (${dur})`;
            this.bookingData.visit_time = isNight ? '07:00 PM' : '07:00 AM';
        }
    },

    getActiveCottage() {
        const cottageId = this.bookingData.category === 'cottage'
            ? (this.bookingData.selected_cottage || '')
            : ((this.bookingData.addon_cottage && this.bookingData.addon_cottage !== 'none') ? this.bookingData.addon_cottage : '');
        return cottageId ? (this.cottagesList.find(c => c.id === cottageId) || null) : null;
    },

    clampEntranceGuestsToCottageCapacity() {
        const cottage = this.getActiveCottage();
        if (!cottage) {
            this.bookingData.adult_qty = 0;
            this.bookingData.senior_qty = 0;
            this.bookingData.child_qty = 0;
            this.bookingData.cottage_guest_count = 0;
            return;
        }
        const maxPax = cottage.pax;
        let adult = Math.max(0, parseInt(this.bookingData.adult_qty || 0));
        let senior = Math.max(0, parseInt(this.bookingData.senior_qty || 0));
        let child = Math.max(0, parseInt(this.bookingData.child_qty || 0));

        if (adult > maxPax) adult = maxPax;
        if (adult + senior > maxPax) senior = Math.max(0, maxPax - adult);
        if (adult + senior + child > maxPax) child = Math.max(0, maxPax - adult - senior);

        if (adult + senior + child === 0) {
            adult = 1;
        }

        this.bookingData.adult_qty = adult;
        this.bookingData.senior_qty = senior;
        this.bookingData.child_qty = child;
        this.bookingData.cottage_guest_count = adult + senior + child;
    },

    onAddonCottageChange(cottageId) {
        this.bookingData.addon_cottage = cottageId || '';
        this.bookingData.selected_cottage = cottageId || '';
        this.clampEntranceGuestsToCottageCapacity();
        this.updateAmenityTitle();
        this.renderBookingStep();
    },

    async changeBookingDate(dateVal) {
        if (!dateVal) return;
        this.bookingData.arrival_date = dateVal;
        this.updateAmenityTitle();
        await this.fetchFacilityAvailability(dateVal, this.bookingData.shift);
        if (this.currentStep === 1 || this.currentStep === 2) {
            this.renderBookingStep();
        }
    },

    async selectShift(shift) {
        this.bookingData.shift = shift;
        this.bookingData.visit_time = shift === 'night' ? '07:00 PM' : '07:00 AM';
        this.updateAmenityTitle();
        await this.fetchFacilityAvailability(this.bookingData.arrival_date, shift);
        if (this.currentStep === 1 || this.currentStep === 2) {
            this.renderBookingStep();
        }
    },

    selectCategory(cat) {
        this.bookingData.category = cat;
        if (cat === 'cottage' && !this.bookingData.selected_cottage && this.bookingData.addon_cottage && this.bookingData.addon_cottage !== 'none') {
            this.bookingData.selected_cottage = this.bookingData.addon_cottage;
        } else if (cat === 'entrance' && (!this.bookingData.addon_cottage || this.bookingData.addon_cottage === 'none') && this.bookingData.selected_cottage) {
            this.bookingData.addon_cottage = this.bookingData.selected_cottage;
        }
        this.updateAmenityTitle();
        this.renderBookingStep();
    },

    showCustomAlertModal(title, message, type = 'warning') {
        let modal = document.getElementById('cvCustomAlertModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'cvCustomAlertModal';
            modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.72); backdrop-filter:blur(5px); z-index:99999; display:flex; align-items:center; justify-content:center; padding:1rem;';
            document.body.appendChild(modal);
        }
        const isDanger = (type === 'danger' || type === 'error' || type === 'cancellation');
        const accentColor = isDanger ? '#ef4444' : '#0284c7';
        const bgBadge = isDanger ? '#fef2f2' : '#f0f9ff';
        const borderBadge = isDanger ? '#fecaca' : '#bae6fd';
        const icon = isDanger ? '🚫' : 'ℹ️';

        modal.innerHTML = `
            <div style="background:#ffffff; border-radius:20px; width:100%; max-width:460px; padding:1.75rem; box-shadow:0 25px 50px -12px rgba(0,0,0,0.35); border-top:5px solid ${accentColor}; font-family:'Plus Jakarta Sans',sans-serif;">
                <div style="display:flex; align-items:center; gap:0.85rem; margin-bottom:1rem;">
                    <div style="width:46px; height:46px; border-radius:12px; background:${bgBadge}; border:1px solid ${borderBadge}; display:flex; align-items:center; justify-content:center; font-size:1.35rem; flex-shrink:0;">
                        ${icon}
                    </div>
                    <div>
                        <h3 style="margin:0; font-size:1.15rem; font-weight:800; color:#0f172a;">${title}</h3>
                        <span style="font-size:0.76rem; color:#64748b; font-weight:600;">Coco Valley System Notice</span>
                    </div>
                </div>
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:1rem; font-size:0.88rem; color:#334155; line-height:1.55; white-space:pre-line; margin-bottom:1.35rem;">${message}</div>
                <div style="display:flex; justify-content:flex-end;">
                    <button type="button" onclick="document.getElementById('cvCustomAlertModal').style.display='none'" style="background:${accentColor}; color:#fff; border:none; border-radius:10px; padding:0.65rem 1.5rem; font-weight:800; font-size:0.88rem; cursor:pointer; box-shadow:0 4px 12px rgba(0,0,0,0.12);">
                        Understood
                    </button>
                </div>
            </div>
        `;
        modal.style.display = 'flex';
    },

    selectCottage(id, isSoldOut = false) {
        if (isSoldOut) {
            const c = this.cottagesList.find(item => item.id === id);
            this.showCustomAlertModal(
                'Fully Booked Cottage Notice',
                `${c ? c.name : 'This cottage'} is 100% fully booked for ${this.bookingData.shift === 'night' ? 'Night Shift (7:00 PM – 5:00 AM)' : 'Day Shift (7:00 AM – 5:00 PM)'} on ${this.bookingData.arrival_date}.\n\nPlease choose an available cottage marked in green or switch to a different date or shift.`,
                'danger'
            );
            return;
        }
        this.bookingData.selected_cottage = id;
        this.bookingData.addon_cottage = id;
        this.clampEntranceGuestsToCottageCapacity();
        this.updateAmenityTitle();
        this.renderBookingStep();
    },

    selectRoom(id, isSoldOut = false) {
        if (isSoldOut) {
            const r = this.roomsList.find(item => item.id === id);
            this.showCustomAlertModal(
                'Fully Booked Room Notice',
                `${r ? r.name : 'This room'} is 100% fully booked for ${this.bookingData.room_duration === '22hrs' ? '22 Hours (Overnight Stay)' : (this.bookingData.shift === 'night' ? 'Night Shift' : 'Day Shift')} on ${this.bookingData.arrival_date}.\n\nPlease choose another available room in the table or switch date/duration.`,
                'danger'
            );
            return;
        }
        this.bookingData.selected_room = id;
        const r = this.roomsList.find(item => item.id === id);
        if (r) {
            const maxExtra = Math.max(0, (r.maxPax || r.pax) - r.pax);
            this.bookingData.extra_person_qty = Math.min(Math.max(0, parseInt(this.bookingData.extra_person_qty || 0)), maxExtra);
        } else {
            this.bookingData.extra_person_qty = 0;
        }
        this.updateAmenityTitle();
        this.renderBookingStep();
    },

    async selectRoomDuration(dur) {
        this.bookingData.room_duration = dur;
        this.updateAmenityTitle();
        await this.fetchFacilityAvailability(this.bookingData.arrival_date, this.bookingData.shift);
        this.renderBookingStep();
    },

    updateCount(field, delta) {
        if (field === 'extra_person_qty') {
            const room = this.roomsList.find(r => r.id === this.bookingData.selected_room);
            if (!room) return;
            const maxPax = room.maxPax || room.pax;
            const maxExtra = Math.max(0, maxPax - room.pax);
            const curExtra = Math.max(0, parseInt(this.bookingData.extra_person_qty || 0));
            this.bookingData.extra_person_qty = Math.max(0, Math.min(maxExtra, curExtra + delta));
            this.renderBookingStep();
            return;
        }
        if (field === 'cottage_guest_count') {
            const cottage = this.getActiveCottage();
            if (!cottage) return;
            const curPax = Math.max(1, parseInt(this.bookingData.cottage_guest_count || 1));
            this.bookingData.cottage_guest_count = Math.max(1, Math.min(cottage.pax, curPax + delta));
            this.renderBookingStep();
            return;
        }
        if (field === 'adult_qty' || field === 'senior_qty' || field === 'child_qty') {
            const cottage = this.getActiveCottage();
            if (!cottage) {
                return;
            }
            const maxPax = cottage.pax;
            const adult = Math.max(0, parseInt(this.bookingData.adult_qty || 0));
            const senior = Math.max(0, parseInt(this.bookingData.senior_qty || 0));
            const child = Math.max(0, parseInt(this.bookingData.child_qty || 0));
            const curVal = Math.max(0, parseInt(this.bookingData[field] || 0));
            const otherTotal = (adult + senior + child) - curVal;
            const maxForField = Math.max(0, maxPax - otherTotal);

            this.bookingData[field] = Math.max(0, Math.min(maxForField, curVal + delta));
            this.bookingData.cottage_guest_count = Math.max(0, parseInt(this.bookingData.adult_qty || 0)) + Math.max(0, parseInt(this.bookingData.senior_qty || 0)) + Math.max(0, parseInt(this.bookingData.child_qty || 0));
            this.renderBookingStep();
            return;
        }

        const cur = Math.max(0, parseInt(this.bookingData[field] || 0) + delta);
        this.bookingData[field] = cur;
        this.renderBookingStep();
    },

    setCount(field, val) {
        let num = parseInt(val);
        if (isNaN(num)) num = 0;

        if (field === 'cottage_guest_count') {
            const cottage = this.getActiveCottage();
            if (!cottage) return;
            num = Math.max(1, Math.min(cottage.pax, num));
        } else if (field === 'extra_person_qty') {
            const room = this.roomsList.find(r => r.id === this.bookingData.selected_room);
            if (!room) return;
            const maxPax = room.maxPax || room.pax;
            const maxExtra = Math.max(0, maxPax - room.pax);
            num = Math.max(0, Math.min(maxExtra, num));
        } else if (field === 'adult_qty' || field === 'senior_qty' || field === 'child_qty') {
            const cottage = this.getActiveCottage();
            if (!cottage) {
                num = 0;
            } else {
                const maxPax = cottage.pax;
                const adult = Math.max(0, parseInt(this.bookingData.adult_qty || 0));
                const senior = Math.max(0, parseInt(this.bookingData.senior_qty || 0));
                const child = Math.max(0, parseInt(this.bookingData.child_qty || 0));
                const curVal = Math.max(0, parseInt(this.bookingData[field] || 0));
                const otherTotal = (adult + senior + child) - curVal;
                const maxForField = Math.max(0, maxPax - otherTotal);
                num = Math.max(0, Math.min(maxForField, num));
            }
        } else {
            num = Math.max(0, num);
        }

        this.bookingData[field] = num;
        if (field === 'adult_qty' || field === 'senior_qty' || field === 'child_qty') {
            this.bookingData.cottage_guest_count = Math.max(0, parseInt(this.bookingData.adult_qty || 0)) + Math.max(0, parseInt(this.bookingData.senior_qty || 0)) + Math.max(0, parseInt(this.bookingData.child_qty || 0));
        }
        this.renderBookingStep();
    },

    init() {
        if (typeof window !== 'undefined' && window.COCO_LOGGED_IN_CUSTOMER) {
            this.currentCustomer = window.COCO_LOGGED_IN_CUSTOMER;
        }

        if (typeof window !== 'undefined' && window.COCO_INITIAL_AVAILABILITY) {
            this.facilityAvailability = window.COCO_INITIAL_AVAILABILITY;
            const initDate = this.bookingData.arrival_date || new Date().toISOString().split('T')[0];
            const initShift = this.bookingData.shift || 'day';
            this.availabilityCache[`${initDate}_${initShift}`] = window.COCO_INITIAL_AVAILABILITY;
        }

        // Initialize Quick Booking Form date picker
        const bDate = document.getElementById('bookingDate');
        if (bDate) {
            const today = new Date().toISOString().split('T')[0];
            bDate.min = today;
            if (!bDate.value) {
                bDate.value = today;
            }
        }

        this.bindEvents();
        this.initNavbar();

        if (typeof window !== 'undefined' && typeof window.COCO_LOGGED_IN_CUSTOMER !== 'undefined') {
            this.currentCustomer = window.COCO_LOGGED_IN_CUSTOMER;
            this.updateCustomerUI();
        } else {
            this.checkCurrentCustomer();
        }

        // Synchronize initial and remote dynamic pricing
        if (typeof window !== 'undefined' && window.COCO_PRICING) {
            this.syncDynamicPricing(window.COCO_PRICING);
        } else {
            fetch('api.php?action=get_pricing')
                .then(r => r.json())
                .then(res => {
                    if (res.success && res.data) {
                        this.syncDynamicPricing(res.data);
                    }
                })
                .catch(() => { });
        }

        this.loadAttractions();
        this.loadTickets();
        this.initParkMap();

        // Check URL parameters for direct booking actions (e.g. redirected from login/register)
        if (typeof window !== 'undefined' && window.location) {
            const urlParams = new URLSearchParams(window.location.search);
            const action = urlParams.get('action');
            const pass = urlParams.get('pass') || 'Day Swim Pass';
            if (action === 'book' || urlParams.get('book') === '1') {
                const dateParam = urlParams.get('date');
                if (dateParam) {
                    this.bookingData.arrival_date = dateParam;
                    const bDateInput = document.getElementById('bookingDate');
                    if (bDateInput) bDateInput.value = dateParam;
                }
                if (this.isCustomerAuthenticated()) {
                    this.openBookingModal(pass, 2);
                } else {
                    this.pendingBookingAfterAuth = true;
                    this.savedPassType = pass;
                    this.savedTargetStep = 2;
                    if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
                }
            }
        }
    },

    isCustomerAuthenticated() {
        return !!(this.currentCustomer && (this.currentCustomer.id || this.currentCustomer.customer_code || this.currentCustomer.email));
    },

    handleBookClick(passType = 'Day Swim Pass') {
        if (passType) {
            this.savedPassType = passType;
            this.updatePassSelection(passType);
        }
        if (!this.isCustomerAuthenticated()) {
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }
        this.openBookingModal(passType, 1);
    },

    handleQuickBookingSubmit(e) {
        if (e && e.preventDefault) e.preventDefault();
        const dateInput = document.getElementById('bookingDate');
        const passInput = document.getElementById('bookingPassType');
        const d = dateInput ? dateInput.value : '';
        const passType = passInput ? passInput.value : 'Day Swim Pass';

        if (d) {
            this.bookingData.arrival_date = d;
        }
        this.updatePassSelection(passType);
        this.savedPassType = passType;
        this.savedTargetStep = 2;

        if (!this.isCustomerAuthenticated()) {
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }

        // Open modal straight to Step 2 so authenticated user can immediately choose quantities and see pricing
        this.openBookingModal(passType, 2);
    },

    bindEvents() {
        // Quick booking form on hero section
        const quickForm = document.getElementById('quickBookingForm');
        if (quickForm) {
            quickForm.addEventListener('submit', (e) => {
                this.handleQuickBookingSubmit(e);
            });
        }
    },

    initNavbar() {
        const toggle = document.getElementById('navToggle');
        const drawer = document.getElementById('mobileDrawer');
        const overlay = document.getElementById('mobileOverlay');
        const closeBtn = document.getElementById('mobileDrawerClose');
        const userBtn = document.getElementById('navUserBtn');
        const userDropdown = document.getElementById('navUserDropdown');

        if (toggle) {
            toggle.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleMobileMenu();
            });
        }

        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeMobileMenu());
        }

        if (overlay) {
            overlay.addEventListener('click', () => this.closeMobileMenu());
        }

        // Close mobile drawer when clicking anchor links
        document.querySelectorAll('.mobile-nav-link').forEach(link => {
            link.addEventListener('click', () => {
                this.closeMobileMenu();
            });
        });

        // User Dropdown toggle
        if (userBtn && userDropdown) {
            userBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = userDropdown.classList.contains('open');
                userDropdown.classList.toggle('open');
                userBtn.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
            });

            document.addEventListener('click', (e) => {
                if (!userDropdown.contains(e.target)) {
                    userDropdown.classList.remove('open');
                    userBtn.setAttribute('aria-expanded', 'false');
                }
            });
        }

        // ESC key listener to close modals/menu/dropdowns
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const termsModal = document.getElementById('termsModal');
                if (termsModal && (termsModal.classList.contains('active') || termsModal.style.display === 'flex')) {
                    this.closeTermsModal();
                    return;
                }
                this.closeMobileMenu();
                if (userDropdown) {
                    userDropdown.classList.remove('open');
                    if (userBtn) userBtn.setAttribute('aria-expanded', 'false');
                }
            }
        });

        // Active link scrollspy
        this.initScrollspy();
    },

    openMobileMenu() {
        const drawer = document.getElementById('mobileDrawer');
        const overlay = document.getElementById('mobileOverlay');
        const toggle = document.getElementById('navToggle');
        if (drawer && overlay) {
            drawer.classList.add('open');
            overlay.classList.add('open');
            drawer.setAttribute('aria-hidden', 'false');
            if (toggle) {
                toggle.classList.add('open');
                toggle.setAttribute('aria-expanded', 'true');
            }
            document.body.style.overflow = 'hidden';
        }
    },

    closeMobileMenu() {
        const drawer = document.getElementById('mobileDrawer');
        const overlay = document.getElementById('mobileOverlay');
        const toggle = document.getElementById('navToggle');
        if (drawer && overlay) {
            drawer.classList.remove('open');
            overlay.classList.remove('open');
            drawer.setAttribute('aria-hidden', 'true');
            if (toggle) {
                toggle.classList.remove('open');
                toggle.setAttribute('aria-expanded', 'false');
            }
            document.body.style.overflow = '';
        }
    },

    toggleMobileMenu() {
        const drawer = document.getElementById('mobileDrawer');
        if (drawer && drawer.classList.contains('open')) {
            this.closeMobileMenu();
        } else {
            this.openMobileMenu();
        }
    },

    initScrollspy() {
        const desktopLinks = document.querySelectorAll('.nav-links .nav-link');
        const mobileLinks = document.querySelectorAll('.mobile-nav-links .mobile-nav-link');
        const navbar = document.getElementById('siteNavbar');

        // Target all section IDs that exist in the navigation links
        const sectionIds = ['home', 'attractions', 'gallery', 'rates', 'info', 'reminders', 'location'];

        const setActiveLink = (currentId) => {
            if (!currentId) return;

            desktopLinks.forEach(link => {
                const href = link.getAttribute('href') || '';
                if (href === '#' + currentId) {
                    link.classList.add('active');
                } else if (href.startsWith('#')) {
                    link.classList.remove('active');
                }
            });

            mobileLinks.forEach(link => {
                const href = link.getAttribute('href') || '';
                if (href === '#' + currentId) {
                    link.classList.add('active');
                } else if (href.startsWith('#')) {
                    link.classList.remove('active');
                }
            });
        };

        const updateActiveNav = () => {
            const scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
            const windowHeight = window.innerHeight;
            const docHeight = document.documentElement.scrollHeight;

            // Toggle navbar shadow class on scroll
            if (navbar) {
                if (scrollY > 15) {
                    navbar.classList.add('scrolled');
                } else {
                    navbar.classList.remove('scrolled');
                }
            }

            // 1. If reached bottom of document, highlight the last section ('location')
            if (scrollY + windowHeight >= docHeight - 60) {
                setActiveLink('location');
                return;
            }

            // 2. If near top of page, highlight 'home'
            if (scrollY < 140) {
                setActiveLink('home');
                return;
            }

            // 3. Evaluate sections using viewport coordinates (bottom to top)
            const triggerOffset = 180; // Distance from top of viewport
            let activeId = null;

            for (let i = sectionIds.length - 1; i >= 0; i--) {
                const id = sectionIds[i];
                const el = document.getElementById(id);
                if (el) {
                    const rect = el.getBoundingClientRect();
                    // Section counts as active if its top crossed the threshold and its bottom is still visible
                    if (rect.top <= triggerOffset && rect.bottom > 80) {
                        activeId = id;
                        break;
                    }
                }
            }

            // Fallback: choose the section with top closest to triggerOffset
            if (!activeId) {
                let closestDist = Infinity;
                sectionIds.forEach(id => {
                    const el = document.getElementById(id);
                    if (el) {
                        const rect = el.getBoundingClientRect();
                        const dist = Math.abs(rect.top - triggerOffset);
                        if (dist < closestDist) {
                            closestDist = dist;
                            activeId = id;
                        }
                    }
                });
            }

            if (activeId) {
                setActiveLink(activeId);
            }
        };

        // Smooth scroll handling for clicking nav links with offset
        const handleNavClick = (e, link) => {
            const href = link.getAttribute('href');
            if (href && href.startsWith('#')) {
                const targetId = href.substring(1);
                const targetEl = document.getElementById(targetId);
                if (targetEl) {
                    e.preventDefault();
                    setActiveLink(targetId);

                    const navHeight = 75;
                    const elTop = targetEl.getBoundingClientRect().top + window.pageYOffset;
                    window.scrollTo({
                        top: Math.max(0, elTop - navHeight),
                        behavior: 'smooth'
                    });

                    if (history.pushState) {
                        history.pushState(null, null, '#' + targetId);
                    }
                }
            }
        };

        desktopLinks.forEach(link => {
            link.addEventListener('click', (e) => handleNavClick(e, link));
        });

        mobileLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                handleNavClick(e, link);
                this.closeMobileMenu();
            });
        });

        // Throttle scroll events using requestAnimationFrame for 60fps performance
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    updateActiveNav();
                    ticking = false;
                });
                ticking = true;
            }
        }, { passive: true });

        window.addEventListener('resize', updateActiveNav, { passive: true });
        window.addEventListener('load', updateActiveNav, { passive: true });

        // Initial sync
        setTimeout(updateActiveNav, 150);
        setTimeout(updateActiveNav, 500);
        updateActiveNav();
    },

    async checkCurrentCustomer() {
        try {
            const res = await fetch('api.php?action=get_current_customer');
            const json = await res.json();
            if (json.success && json.data) {
                this.currentCustomer = json.data;
                this.updateCustomerUI();
            }
        } catch (e) {
            console.error("Error checking customer session:", e);
        }
    },

    updateCustomerUI() {
        const authSection = document.getElementById('navAuthSection');
        const noticeEl = document.getElementById('bookingAccountNotice');
        const mobileHeaderSection = document.getElementById('mobileAuthHeaderSection');
        const mobileFooterSection = document.getElementById('mobileAuthFooterSection');
        const navAuthBtn = document.getElementById('navAuthBtn');

        if (this.currentCustomer) {
            const name = this.currentCustomer.first_name || this.currentCustomer.full_name || 'Customer';

            if (authSection) {
                authSection.innerHTML = `
                    <div class="nav-user-dropdown" id="navUserDropdown">
                        <button class="nav-user-btn" id="navUserBtn" type="button" aria-expanded="false" aria-label="Customer account menu" onclick="this.parentElement.classList.toggle('open')">
                            <span class="nav-user-avatar">
                                <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                            </span>
                            <span class="nav-user-name">${this.escapeHtml(name)}</span>
                            <svg class="dropdown-chevron" viewBox="0 0 20 20" fill="currentColor" style="width:14px; height:14px;">
                                <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
                            </svg>
                        </button>
                        <div class="nav-dropdown-menu" id="navDropdownMenu">
                            <div class="dropdown-header">
                                <strong>${this.escapeHtml(name)}</strong>
                                <span>Customer Account</span>
                            </div>
                            <div class="dropdown-items">
                                <a href="customer/dashboard.php" class="dropdown-item">Dashboard</a>
                                <a href="customer/bookings.php" class="dropdown-item">My Bookings</a>
                                <a href="customer/profile.php" class="dropdown-item">Profile Settings</a>
                                <div class="dropdown-divider"></div>
                                <a href="customer/logout.php" id="customerNavLogoutBtn" onclick="return confirmCustomerLogout(event, 'customer/logout.php');" class="dropdown-item dropdown-item-danger">Logout</a>
                            </div>
                        </div>
                    </div>
                `;
            }

            if (mobileHeaderSection) {
                mobileHeaderSection.innerHTML = `
                    <div class="mobile-user-card" style="margin-bottom:1rem;">
                        <div class="mobile-user-avatar">
                            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                        </div>
                        <div class="mobile-user-info">
                            <h4>${this.escapeHtml(name)}</h4>
                            <span>Signed In Customer</span>
                        </div>
                    </div>
                    <div class="mobile-section-label">Customer Portal</div>
                    <ul class="mobile-nav-links" style="margin-bottom:1rem;">
                        <li><a href="customer/dashboard.php" class="mobile-nav-link">Dashboard</a></li>
                        <li><a href="customer/bookings.php" class="mobile-nav-link">My Bookings</a></li>
                        <li><a href="customer/profile.php" class="mobile-nav-link">Profile Settings</a></li>
                    </ul>
                    <div class="mobile-section-label">Explore Resort</div>
                `;
            }

            if (mobileFooterSection) {
                mobileFooterSection.innerHTML = `
                    <a href="customer/logout.php" id="customerMobileLogoutBtn" onclick="return confirmCustomerLogout(event, 'customer/logout.php');" class="btn btn-outline" style="width:100%; justify-content:center; color:var(--coral); border-color:var(--coral); text-decoration:none;">
                        Logout
                    </a>
                `;
            }

            if (noticeEl) {
                noticeEl.style.display = 'none';
            }

            if (navAuthBtn) {
                navAuthBtn.innerHTML = `
                    <button class="btn btn-outline" onclick="CustomerApp.openPortalModal()">
                        ${this.escapeHtml(name)}
                    </button>
                `;
            }
        } else {
            if (authSection) {
                authSection.innerHTML = `
                    <a href="login.php" class="btn btn-outline nav-btn-login" style="text-decoration:none;">
                        Login
                    </a>
                    <a href="register.php" class="btn btn-outline nav-btn-register" style="text-decoration:none; background:var(--primary-light); color:var(--primary); font-weight:700; border-color:var(--primary);">
                        Register
                    </a>
                `;
            }

            if (mobileHeaderSection) {
                mobileHeaderSection.innerHTML = '';
            }

            if (mobileFooterSection) {
                mobileFooterSection.innerHTML = `
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; width:100%;">
                        <a href="login.php" class="btn btn-outline" style="justify-content:center; text-decoration:none;">Login</a>
                        <a href="register.php" class="btn btn-outline" style="justify-content:center; text-decoration:none; background:var(--primary-light); color:var(--primary); font-weight:700;">Register</a>
                    </div>
                `;
            }

            if (noticeEl) {
                noticeEl.style.display = 'none';
            }

            if (navAuthBtn) {
                navAuthBtn.innerHTML = `
                    <a href="login.php" class="btn btn-outline" style="text-decoration:none;">
                        Guest Login / Portal
                    </a>
                `;
            }
        }
    },

    async loadAttractions() {
        const grid = document.getElementById('attractionsGrid');
        if (!grid) return;

        try {
            const res = await fetch('api.php?action=get_attractions');
            const json = await res.json();

            if (json.success && json.data && json.data.length > 0) {
                const items = json.data.filter(attr => {
                    const n = ((attr.name || '') + ' ' + (attr.type || '')).toLowerCase();
                    return !n.includes('cabana') && !n.includes('villa');
                });

                grid.innerHTML = items.map(attr => {
                    const rawStatus = (attr.status || 'Open').toString().trim();
                    const isOpen = ['open', 'operational', 'available', 'active'].includes(rawStatus.toLowerCase());
                    const isMaint = ['maintenance', 'under maintenance', 'repair'].includes(rawStatus.toLowerCase());
                    const isClosed = ['closed', 'inactive', 'unavailable'].includes(rawStatus.toLowerCase());

                    const badgeText = isOpen ? 'Open' : (isMaint ? 'Under Maintenance' : (isClosed ? 'Closed' : rawStatus));
                    const statusClass = isOpen ? 'badge-open' : (isClosed ? 'badge-closed' : 'badge-maint');

                    let img = attr.image_path;
                    if (!img) {
                        const nameLower = attr.name.toLowerCase();
                        if (nameLower.includes('slide')) img = 'assets/images/slides.jpg';
                        else if (nameLower.includes('river')) img = 'assets/images/lazy_river.jpg';
                        else if (nameLower.includes('night')) img = 'assets/images/night_view.jpg';
                        else if (nameLower.includes('kiddie') || nameLower.includes('splash')) img = 'assets/images/kiddie_splash.jpg';
                        else img = 'assets/images/slides.jpg';
                    }

                    const isNight = attr.name.toLowerCase().includes('night');
                    const btnLabel = isNight ? 'Book Night Swim Pass' : 'Book Admission Pass';
                    const bookTarget = isNight ? 'Night Swim Pass' : 'Day Swim Pass';

                    const rawReason = (attr.maintenance_reason || attr.maintenance_remarks || '').toString().trim();
                    const schedFallback = (!isOpen && attr.maintenance_schedule && !['routine daily cleaning', 'routine daily inspection'].includes(attr.maintenance_schedule.toLowerCase().trim()))
                        ? attr.maintenance_schedule.toString().trim()
                        : '';
                    const maintReason = rawReason || schedFallback || (isClosed ? 'Temporarily closed for guest safety and facility maintenance.' : 'Scheduled safety inspection and facility maintenance in progress.');
                    const showMaintNotice = !isOpen && (isMaint || isClosed || rawReason !== '');

                    return `
                        <div class="attraction-card" style="${showMaintNotice ? 'border:1.5px solid ' + (isClosed ? '#fca5a5' : '#fcd34d') + ';' : ''}">
                            <div class="attraction-banner" style="position:relative; height:220px; overflow:hidden; border-radius:18px 18px 0 0; background:#0f172a;">
                                <img src="${img}" alt="${this.escapeHtml(attr.name)}" class="attraction-img" style="width:100%; height:100%; object-fit:cover; transition:transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);" onerror="this.onerror=null; this.src='assets/images/slides.jpg';">
                                <span class="attraction-badge ${statusClass}" style="position:absolute; top:12px; right:12px; z-index:2; backdrop-filter:blur(6px);">${this.escapeHtml(badgeText)}</span>
                                <div style="position:absolute; bottom:0; left:0; right:0; height:65%; background:linear-gradient(to top, rgba(15,23,42,0.85) 0%, rgba(15,23,42,0.4) 60%, transparent 100%); pointer-events:none;"></div>
                            </div>
                            <div class="attraction-body" style="padding:1.4rem; display:flex; flex-direction:column; flex:1; justify-content:space-between; background:#ffffff;">
                                <div>
                                    <h3 class="attraction-title" style="font-family:'Outfit',sans-serif; font-size:1.25rem; font-weight:800; color:#0f172a; margin-bottom:0.45rem; line-height:1.3;">${this.escapeHtml(attr.name)}</h3>
                                    <div class="attraction-meta" style="display:flex; flex-wrap:wrap; gap:0.6rem; font-size:0.82rem; color:#0284c7; margin-bottom:0.75rem; font-weight:700;">
                                        <span style="background:#e0f2fe; padding:0.25rem 0.65rem; border-radius:20px;">${this.escapeHtml(attr.type || 'Attraction')}</span>
                                        <span style="background:#f1f5f9; color:#475569; padding:0.25rem 0.65rem; border-radius:20px;">Capacity: ${this.escapeHtml(attr.capacity_pax || attr.capacity || '100 Pax')}</span>
                                    </div>
                                    <p class="attraction-desc" style="font-size:0.88rem; color:#475569; line-height:1.55; margin-bottom:${showMaintNotice ? '0.85rem' : '1.35rem'};">${this.escapeHtml(attr.description || 'Experience the ultimate tropical water adventure at Coco Valley Richnez Waterpark!')}</p>
                                    ${showMaintNotice ? `
                                        <div style="background:${isClosed ? '#fef2f2' : '#fffbeb'}; border:1.5px solid ${isClosed ? '#fecaca' : '#fde68a'}; border-left:4px solid ${isClosed ? '#ef4444' : '#f59e0b'}; border-radius:10px; padding:0.7rem 0.9rem; margin-bottom:1.15rem; font-size:0.82rem; color:${isClosed ? '#991b1b' : '#92400e'}; line-height:1.45;">
                                            <strong style="display:flex; align-items:center; gap:0.35rem; color:${isClosed ? '#b91c1c' : '#b45309'}; font-size:0.74rem; text-transform:uppercase; letter-spacing:0.03em; margin-bottom:0.2rem;">
                                                ${isClosed ? '⛔ Closure Reason / Advisory:' : '🔧 Reason for Maintenance:'}
                                            </strong>
                                            <span style="font-weight:600; color:${isClosed ? '#7f1d1d' : '#78350f'}; display:block;">${this.escapeHtml(maintReason)}</span>
                                        </div>
                                    ` : ''}
                                </div>
                                <button class="btn btn-primary" style="width:100%; font-size:0.92rem; font-weight:700; border-radius:12px; padding:0.8rem 1rem; display:flex; align-items:center; justify-content:center; gap:0.4rem; box-shadow:0 4px 14px rgba(2, 132, 199, 0.35);" onclick="CustomerApp.openBookingModal('${bookTarget}')">
                                    ${btnLabel}
                                </button>
                            </div>
                        </div>
                    `;
                }).join('');
            } else {
                this.renderDefaultAttractions(grid);
            }
        } catch (e) {
            console.error("Error loading attractions:", e);
            this.renderDefaultAttractions(grid);
        }
    },

    renderDefaultAttractions(grid) {
        const defaults = [
            { name: '5-Story Aqua Cyclone Twin Slides', type: '5-Story Speed Slides', capacity: '150 Riders / hr', image: 'assets/images/slides.jpg', desc: 'The iconic Coco Valley landmark stone cliff with 4 multi-color high-speed body water slides (blue, red, yellow, green) descending into deep cooling splashdown plunge pools.', bookTarget: 'Day Swim Pass', btnLabel: 'Book Admission Pass' },
            { name: 'Lazy Coconut River & Rainbow Bridges', type: 'Scenic River Float', capacity: '300 Floaters', image: 'assets/images/lazy_river.jpg', desc: 'Grab an inflatable ring float and cruise through our 500-meter winding river passing beneath charming red arched bridges, towering coconut trees, and refreshing water sprayers.', bookTarget: 'Day Swim Pass', btnLabel: 'Book Admission Pass' },
            { name: 'Illuminated Night Swimming Experience', type: 'Night Shift (7 PM – 4 AM)', capacity: '400+ Swimmers', image: 'assets/images/night_view.jpg', desc: 'Experience Coco Valley when the sun goes down! Underwater multi-color LED lighting illuminates the pools, accompanied by soothing music and cool poolside breezes under the stars.', bookTarget: 'Night Swim Pass', btnLabel: 'Book Night Swim Pass' },
            { name: 'Kiddie Mushroom Splash Kingdom', type: 'Kids Splash Playground', capacity: '200 Kids & Families', image: 'assets/images/kiddie_splash.jpg', desc: 'A safe zero-depth and shallow splash pool playground featuring giant mushroom water umbrella showers, mini rainbow slides, water spray jets, and colorful lollipop garden decor.', bookTarget: 'Day Swim Pass', btnLabel: 'Book Family Passes' }
        ];

        grid.innerHTML = defaults.map(attr => `
            <div class="attraction-card">
                <div class="attraction-banner" style="position:relative; height:220px; overflow:hidden; border-radius:18px 18px 0 0; background:#0f172a;">
                    <img src="${attr.image}" alt="${attr.name}" class="attraction-img" style="width:100%; height:100%; object-fit:cover; transition:transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);">
                    <span class="attraction-badge badge-open" style="position:absolute; top:12px; right:12px; z-index:2; backdrop-filter:blur(6px);">Open</span>
                    <div style="position:absolute; bottom:0; left:0; right:0; height:65%; background:linear-gradient(to top, rgba(15,23,42,0.85) 0%, rgba(15,23,42,0.4) 60%, transparent 100%); pointer-events:none;"></div>
                </div>
                <div class="attraction-body" style="padding:1.4rem; display:flex; flex-direction:column; flex:1; justify-content:space-between; background:#ffffff;">
                    <div>
                        <h3 class="attraction-title" style="font-family:'Outfit',sans-serif; font-size:1.25rem; font-weight:800; color:#0f172a; margin-bottom:0.45rem; line-height:1.3;">${attr.name}</h3>
                        <div class="attraction-meta" style="display:flex; flex-wrap:wrap; gap:0.6rem; font-size:0.82rem; color:#0284c7; margin-bottom:0.75rem; font-weight:700;">
                            <span style="background:#e0f2fe; padding:0.25rem 0.65rem; border-radius:20px;">${attr.type}</span>
                            <span style="background:#f1f5f9; color:#475569; padding:0.25rem 0.65rem; border-radius:20px;">Capacity: ${attr.capacity}</span>
                        </div>
                        <p class="attraction-desc" style="font-size:0.88rem; color:#475569; line-height:1.55; margin-bottom:1.35rem;">${attr.desc}</p>
                    </div>
                    <button class="btn btn-primary" style="width:100%; font-size:0.92rem; font-weight:700; border-radius:12px; padding:0.8rem 1rem; display:flex; align-items:center; justify-content:center; gap:0.4rem; box-shadow:0 4px 14px rgba(2, 132, 199, 0.35);" onclick="CustomerApp.openBookingModal('${attr.bookTarget}')">
                        ${attr.btnLabel}
                    </button>
                </div>
            </div>
        `).join('');
    },

    async loadTickets() {
        const container = document.getElementById('passesGrid');
        if (!container) return;

        try {
            const res = await fetch('api.php?action=get_tickets');
            const json = await res.json();
            if (json.success && json.data && json.data.length > 0) {
                // Update pricing cache if tickets exist
                json.data.forEach(t => {
                    const code = t.ticket_code.toLowerCase();
                    if (code.includes('adult')) this.ticketRates.adult = parseFloat(t.price);
                    if (code.includes('kid') || code.includes('child')) this.ticketRates.child = parseFloat(t.price);
                    if (code.includes('senior')) this.ticketRates.senior = parseFloat(t.price);
                    if (code.includes('cabana')) this.ticketRates.cabana = parseFloat(t.price);
                });
            }
        } catch (e) {
            console.error("Error loading ticket rates:", e);
        }
    },

    quickBookForAttraction(name) {
        this.bookingData.notes = `Interested in attraction: ${name}`;
        if (!this.isCustomerAuthenticated()) {
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }
        this.openBookingModal();
    },

    openBookingModal(initialPassType = null, targetStep = 1) {
        const passToUse = initialPassType || this.savedPassType;
        if (passToUse) {
            this.savedPassType = passToUse;
            this.updatePassSelection(passToUse);
        }

        // Account requirement guard: visitors must have an account to book!
        if (!this.isCustomerAuthenticated()) {
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }

        // Pre-fill user data if customer is logged in
        if (this.currentCustomer) {
            this.bookingData.guest_name = this.currentCustomer.full_name || '';
            this.bookingData.contact_number = this.currentCustomer.phone || '';
            this.bookingData.email = this.currentCustomer.email || '';
        }

        this.currentStep = targetStep;
        this.fetchFacilityAvailability(this.bookingData.arrival_date, this.bookingData.shift, false);
        this.renderBookingStep();

        const modal = document.getElementById('bookingModal');
        if (modal) {
            modal.classList.add('active');
            if (document.body) document.body.style.overflow = 'hidden';
        }
    },

    closeBookingModal() {
        const modal = document.getElementById('bookingModal');
        if (modal) modal.classList.remove('active');
        if (document.body) document.body.style.overflow = '';
    },

    setStep(step) {
        if (!this.isCustomerAuthenticated()) {
            this.closeBookingModal();
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }
        this.currentStep = step;
        this.renderBookingStep();
    },

    async goToPassesStep() {
        if (!this.isCustomerAuthenticated()) {
            this.closeBookingModal();
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }
        const dateInput = document.getElementById('step1Date');
        if (dateInput && dateInput.value) {
            this.bookingData.arrival_date = dateInput.value;
        }
        this.updateAmenityTitle();
        await this.fetchFacilityAvailability(this.bookingData.arrival_date, this.bookingData.shift);
        this.setStep(2);
    },

    goToGuestDetailsStep() {
        if (!this.isCustomerAuthenticated()) {
            this.closeBookingModal();
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }
        const capCheck = this.checkCapacityLimits();
        if (!capCheck.valid) {
            this.showCustomAlertModal('Capacity / Availability Notice', capCheck.error, 'danger');
            return;
        }

        const totals = this.calculateTotals();
        if (totals.total <= 0 || totals.guestCount <= 0) {
            this.showCustomAlertModal('Selection Required', 'Please select a cottage or room and assign at least 1 guest before proceeding.', 'warning');
            return;
        }

        this.setStep(3);
    },

    checkCapacityLimits() {
        const cottageAvailMap = (this.facilityAvailability && this.facilityAvailability.cottages) ? this.facilityAvailability.cottages : {};
        const roomAvailMap = (this.facilityAvailability && this.facilityAvailability.rooms) ? this.facilityAvailability.rooms : {};
        const shiftText = this.bookingData.shift === 'night' ? 'Night Shift' : 'Day Shift';

        if (this.bookingData.category === 'cottage') {
            const cottage = this.cottagesList.find(c => c.id === this.bookingData.selected_cottage);
            if (!cottage) {
                return {
                    valid: false,
                    error: `Please select a Cottage or Gazebo before assigning guests.`
                };
            }
            const cAvail = cottageAvailMap[this.bookingData.selected_cottage];
            if (cAvail && cAvail.available <= 0) {
                return {
                    valid: false,
                    error: `Booking cannot proceed. ${cAvail.name} is fully booked for ${this.bookingData.arrival_date} (${shiftText}). Please choose another available cottage.`
                };
            }
            this.clampEntranceGuestsToCottageCapacity();
        } else if (this.bookingData.category === 'room') {
            const room = this.roomsList.find(r => r.id === this.bookingData.selected_room);
            if (!room) {
                return {
                    valid: false,
                    error: `Please select a Room Accommodation before assigning guests.`
                };
            }
            const rAvail = roomAvailMap[this.bookingData.selected_room];
            if (rAvail && rAvail.available <= 0) {
                return {
                    valid: false,
                    error: `Booking cannot proceed. ${rAvail.name} is fully booked for ${this.bookingData.arrival_date} (${this.bookingData.room_duration === '22hrs' ? 'Overnight' : shiftText}). Please choose another available room.`
                };
            }
            const maxPax = room.maxPax || room.pax;
            const maxExtra = Math.max(0, maxPax - room.pax);
            const extraPax = Math.max(0, parseInt(this.bookingData.extra_person_qty || 0));
            this.bookingData.extra_person_qty = Math.min(maxExtra, extraPax);
        } else if (this.bookingData.category === 'entrance') {
            const cottageId = (this.bookingData.addon_cottage && this.bookingData.addon_cottage !== 'none') ? this.bookingData.addon_cottage : '';
            const c = cottageId ? this.cottagesList.find(item => item.id === cottageId) : null;
            if (!c) {
                return {
                    valid: false,
                    error: `Please select an Assigned Cottage or Gazebo before assigning guests.`
                };
            }
            const cAvail = cottageAvailMap[c.id];
            if (cAvail && cAvail.available <= 0) {
                return {
                    valid: false,
                    error: `The assigned cottage (${cAvail.name}) is fully booked for ${this.bookingData.arrival_date} (${shiftText}). Please select an available cottage.`
                };
            }
            this.clampEntranceGuestsToCottageCapacity();
        }

        return { valid: true };
    },

    calculateTotals() {
        const rates = this.getEntranceRates(this.bookingData.arrival_date);
        const isNight = this.bookingData.shift === 'night';
        const shiftLabel = isNight ? 'Night 7:00 PM – 5:00 AM' : 'Day 7:00 AM – 5:00 PM';

        let total = 0;
        let guestCount = 0;
        let itemsBreakdown = [];
        let lineItems = [];

        if (this.bookingData.category === 'entrance') {
            const cottageId = (this.bookingData.addon_cottage && this.bookingData.addon_cottage !== 'none') ? this.bookingData.addon_cottage : '';
            const c = cottageId ? this.cottagesList.find(item => item.id === cottageId) : null;

            if (!c) {
                return { total: 0, guestCount: 0, itemsBreakdown: [], lineItems: [], downpaymentRequired: 0, remainingBalance: 0, rates, shiftLabel, isNight };
            }

            const maxPax = c.pax;
            let adultQty = Math.max(0, parseInt(this.bookingData.adult_qty || 0));
            let seniorQty = Math.max(0, parseInt(this.bookingData.senior_qty || 0));
            let childQty = Math.max(0, parseInt(this.bookingData.child_qty || 0));

            if (adultQty > maxPax) adultQty = maxPax;
            if (adultQty + seniorQty > maxPax) seniorQty = Math.max(0, maxPax - adultQty);
            if (adultQty + seniorQty + childQty > maxPax) childQty = Math.max(0, maxPax - adultQty - seniorQty);

            const effectiveAdult = (adultQty + seniorQty + childQty === 0) ? 1 : adultQty;

            const adultTotal = effectiveAdult * rates.regularRate;
            const seniorTotal = seniorQty * rates.seniorRate;
            const childTotal = childQty * rates.childRate;

            total = adultTotal + seniorTotal + childTotal + c.price;
            guestCount = effectiveAdult + seniorQty + childQty;

            itemsBreakdown.push(`1x ${c.name} (${c.pax} Pax) = ₱${c.price.toLocaleString()}`);
            lineItems.push({ label: `${c.name} (Up to ${c.pax} Pax)`, qtyDesc: `1 × ₱${c.price.toLocaleString()}`, amount: `₱${c.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}` });
            if (effectiveAdult > 0) {
                itemsBreakdown.push(`${effectiveAdult}x Regular Admission (₱${rates.regularRate}) = ₱${adultTotal.toLocaleString()}`);
                lineItems.push({ label: `Regular Entrance Pass (${rates.tierLabel})`, qtyDesc: `${effectiveAdult} × ₱${rates.regularRate.toLocaleString()}`, amount: `₱${adultTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` });
            }
            if (seniorQty > 0) {
                itemsBreakdown.push(`${seniorQty}x Senior / PWD (20% OFF: ₱${rates.seniorRate}) = ₱${seniorTotal.toLocaleString()}`);
                lineItems.push({ label: `Senior Citizen / PWD Pass (20% OFF)`, qtyDesc: `${seniorQty} × ₱${rates.seniorRate.toLocaleString()}`, amount: `₱${seniorTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` });
            }
            if (childQty > 0) {
                itemsBreakdown.push(`${childQty}x Children Below 3ft (FREE)`);
                lineItems.push({ label: `Children Below 3ft Admission`, qtyDesc: `${childQty} × ₱0.00`, amount: `FREE` });
            }
        } else if (this.bookingData.category === 'cottage') {
            const cottage = this.cottagesList.find(c => c.id === this.bookingData.selected_cottage);
            if (!cottage) {
                return { total: 0, guestCount: 0, itemsBreakdown: [], lineItems: [], downpaymentRequired: 0, remainingBalance: 0, rates, shiftLabel, isNight };
            }
            const maxPax = cottage.pax;
            let adultQty = Math.max(0, parseInt(this.bookingData.adult_qty || 0));
            let seniorQty = Math.max(0, parseInt(this.bookingData.senior_qty || 0));
            let childQty = Math.max(0, parseInt(this.bookingData.child_qty || 0));

            if (adultQty > maxPax) adultQty = maxPax;
            if (adultQty + seniorQty > maxPax) seniorQty = Math.max(0, maxPax - adultQty);
            if (adultQty + seniorQty + childQty > maxPax) childQty = Math.max(0, maxPax - adultQty - seniorQty);

            const effectiveAdult = (adultQty + seniorQty + childQty === 0) ? 1 : adultQty;

            const adultTotal = effectiveAdult * rates.regularRate;
            const seniorTotal = seniorQty * rates.seniorRate;
            const childTotal = childQty * rates.childRate;

            total = cottage.price + adultTotal + seniorTotal + childTotal;
            guestCount = effectiveAdult + seniorQty + childQty;

            itemsBreakdown.push(`1x ${cottage.name} Rental (${shiftLabel}) = ₱${cottage.price.toLocaleString()}`);
            lineItems.push({ label: `${cottage.name} Rental (${shiftLabel})`, qtyDesc: `1 × ₱${cottage.price.toLocaleString()}`, amount: `₱${cottage.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}` });
            if (effectiveAdult > 0) {
                itemsBreakdown.push(`${effectiveAdult}x Regular Admission (₱${rates.regularRate}) = ₱${adultTotal.toLocaleString()}`);
                lineItems.push({ label: `Regular Entrance Pass (${rates.tierLabel})`, qtyDesc: `${effectiveAdult} × ₱${rates.regularRate.toLocaleString()}`, amount: `₱${adultTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` });
            }
            if (seniorQty > 0) {
                itemsBreakdown.push(`${seniorQty}x Senior / PWD (20% OFF: ₱${rates.seniorRate}) = ₱${seniorTotal.toLocaleString()}`);
                lineItems.push({ label: `Senior Citizen / PWD Pass (20% OFF)`, qtyDesc: `${seniorQty} × ₱${rates.seniorRate.toLocaleString()}`, amount: `₱${seniorTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` });
            }
            if (childQty > 0) {
                itemsBreakdown.push(`${childQty}x Children Below 3ft (FREE)`);
                lineItems.push({ label: `Children Below 3ft Admission`, qtyDesc: `${childQty} × ₱0.00`, amount: `FREE` });
            }
        } else if (this.bookingData.category === 'room') {
            const room = this.roomsList.find(r => r.id === this.bookingData.selected_room);
            if (!room) {
                return { total: 0, guestCount: 0, itemsBreakdown: [], lineItems: [], downpaymentRequired: 0, remainingBalance: 0, rates, shiftLabel, isNight };
            }
            const is22hr = (this.bookingData.room_duration === '22hrs');
            const roomPrice = is22hr ? room.price22hr : room.price10hr;
            const durLabel = is22hr ? '22 Hours (Overnight)' : `10 Hours (${shiftLabel})`;
            const epCfg = (typeof window !== 'undefined' && window.COCO_PRICING && window.COCO_PRICING.rooms && window.COCO_PRICING.rooms.extra_person) ? window.COCO_PRICING.rooms.extra_person : null;
            const extraRate = is22hr ? (epCfg ? parseFloat(epCfg.price22hr) : 1000) : (epCfg ? parseFloat(epCfg.price10hr) : 500);
            const maxExtra = Math.max(0, (room.maxPax || room.pax) - room.pax);
            const extraPax = Math.max(0, Math.min(maxExtra, parseInt(this.bookingData.extra_person_qty || 0)));
            const extraTotal = extraPax * extraRate;

            total = roomPrice + extraTotal;
            guestCount = room.pax + extraPax;

            itemsBreakdown.push(`1x ${room.name} (${durLabel}) = ₱${roomPrice.toLocaleString()}`);
            itemsBreakdown.push(`FREE Entrance Included for ${room.freeEntrance} Pax`);
            lineItems.push({ label: `${room.name} (${durLabel})`, qtyDesc: `1 × ₱${roomPrice.toLocaleString()}`, amount: `₱${roomPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}` });
            lineItems.push({ label: `Complimentary Swimming Entrance Passes`, qtyDesc: `${room.freeEntrance} Pax Included`, amount: `INCLUDED` });
            if (extraPax > 0) {
                itemsBreakdown.push(`${extraPax}x Extra Person (${durLabel} @ ₱${extraRate}) = ₱${extraTotal.toLocaleString()}`);
                lineItems.push({ label: `Extra Room Guest (${durLabel})`, qtyDesc: `${extraPax} × ₱${extraRate.toLocaleString()}`, amount: `₱${extraTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` });
            }
            itemsBreakdown.push(`Refundable Security Deposit: ₱1,000 (upon check-in)`);
            lineItems.push({ label: `Refundable Room Security Deposit (At Check-In)`, qtyDesc: `Cash at Front Desk`, amount: `₱1,000.00 (Refundable)` });
        }

        const downpaymentRequired = Math.round(total * 0.5 * 100) / 100;
        const remainingBalance = Math.round((total - downpaymentRequired) * 100) / 100;

        return {
            total,
            guestCount,
            itemsBreakdown,
            lineItems,
            downpaymentRequired,
            remainingBalance,
            rates,
            shiftLabel,
            isNight
        };
    },

    renderBookingStep() {
        if (!this.isCustomerAuthenticated()) {
            this.closeBookingModal();
            this.pendingBookingAfterAuth = true;
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }

        const body = document.getElementById('bookingModalBody');
        const footer = document.getElementById('bookingModalFooter');

        // Update step UI indicators
        for (let i = 1; i <= 4; i++) {
            const stepEl = document.getElementById(`stepIndicator${i}`);
            if (stepEl) {
                stepEl.classList.remove('active', 'completed');
                if (i === this.currentStep) stepEl.classList.add('active');
                if (i < this.currentStep) stepEl.classList.add('completed');
            }
        }

        const step2Label = document.getElementById('stepIndicatorLabel2');
        if (step2Label) {
            step2Label.textContent = this.bookingData.category === 'room' ? 'Rooms' : (this.bookingData.category === 'cottage' ? 'Cottages' : 'Passes');
        }

        const totals = this.calculateTotals();
        const rates = totals.rates;
        const isNight = this.bookingData.shift === 'night';

        if (this.currentStep === 1) {
            const step1CottageSelected = (this.bookingData.category === 'entrance' && this.bookingData.addon_cottage && this.bookingData.addon_cottage !== 'none') || (this.bookingData.category === 'cottage' && this.bookingData.selected_cottage);
            const step1RoomSelected = (this.bookingData.category === 'room' && this.bookingData.selected_room);
            const step1CottagesAvail = Math.max(0, (this.facilityAvailability?.total_cottages_available ?? 30) - (step1CottageSelected ? 1 : 0));
            const step1RoomsAvail = Math.max(0, (this.facilityAvailability?.total_rooms_available ?? 10) - (step1RoomSelected ? 1 : 0));

            body.innerHTML = `
                <div class="step-header-box">
                    <span class="step-badge">Step 1 of 4</span>
                    <h4 class="step-heading">Date, Shift &amp; Booking Category</h4>
                    <p class="step-subheading">
                        Select your visit date, preferred swim shift (10 hours), and what you would like to reserve.
                    </p>
                </div>

                <!-- Date Picker -->
                <div class="form-group" style="margin-bottom:1.15rem;">
                    <label style="display:block; font-weight:700; color:#0f172a; font-size:0.88rem; margin-bottom:0.4rem;">Date of Visit *</label>
                    <input type="date" class="form-control booking-date-input" id="step1Date" value="${this.bookingData.arrival_date}" min="${new Date().toISOString().split('T')[0]}" onchange="CustomerApp.changeBookingDate(this.value)">
                </div>

                <!-- Active Rate Badge for Selected Date -->
                <div class="date-rate-card ${rates.isWeekend ? 'weekend' : 'weekday'}">
                    <div class="date-rate-info">
                        <div class="date-rate-icon">
                            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                        </div>
                        <div>
                            <span class="date-rate-title">${rates.dayName} Rates (${rates.tierLabel})</span>
                            <div class="date-rate-sub">Entrance: <strong>₱${rates.regularRate}</strong> Regular &bull; <strong>₱${rates.seniorRate}</strong> Senior/PWD (20% OFF)</div>
                        </div>
                    </div>
                    <span class="date-rate-pill">
                        ${rates.tierLabel} TIER
                    </span>
                </div>

                <!-- Shift Selection Cards -->
                <div class="form-group" style="margin-bottom:1.15rem;">
                    <label style="display:block; font-weight:700; color:#0f172a; font-size:0.88rem; margin-bottom:0.55rem;">Choose Swim Shift (10 Hours) *</label>
                    <div class="booking-shift-grid">
                        <!-- Day Shift -->
                        <div class="shift-select-card ${!isNight ? 'selected' : ''}" onclick="CustomerApp.selectShift('day')">
                            <div class="shift-icon-wrap shift-icon-day">
                                <svg width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
                            </div>
                            <span class="shift-title">Day Swim Shift</span>
                            <span class="shift-hours">7:00 AM – 5:00 PM</span>
                            <span class="shift-action-pill">
                                ${!isNight ? '✓ Selected' : 'Choose Day'}
                            </span>
                        </div>

                        <!-- Night Shift -->
                        <div class="shift-select-card ${isNight ? 'selected night-selected' : ''}" onclick="CustomerApp.selectShift('night')">
                            <div class="shift-icon-wrap shift-icon-night">
                                <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"></path></svg>
                            </div>
                            <span class="shift-title">Night Swim Shift</span>
                            <span class="shift-hours">7:00 PM – 5:00 AM</span>
                            <span class="shift-action-pill">
                                ${isNight ? '✓ Selected' : 'Choose Night'}
                            </span>
                        </div>
                    </div>
                </div>

                <!-- Real-Time Availability Bar -->
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:0.85rem 1rem; margin-bottom:1.15rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem;">
                    <div style="display:flex; align-items:center; gap:0.5rem;">
                        <span style="width:10px; height:10px; border-radius:50%; background:${(this.facilityAvailability?.total_cottages_available ?? 1) > 0 || (this.facilityAvailability?.total_rooms_available ?? 1) > 0 ? '#10b981' : '#ef4444'}; display:inline-block; box-shadow:0 0 0 3px ${(this.facilityAvailability?.total_cottages_available ?? 1) > 0 ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'};"></span>
                        <strong style="font-size:0.84rem; color:#0f172a;">Live Facility Availability for ${this.bookingData.arrival_date} (${isNight ? 'Night Shift 7pm–5am' : 'Day Shift 7am–5pm'}):</strong>
                    </div>
                    <div style="display:flex; gap:0.5rem; font-size:0.78rem; flex-wrap:wrap;">
                        <span style="background:${(this.facilityAvailability?.total_cottages_available ?? 1) > 0 ? '#ecfdf5' : '#fef2f2'}; border:1px solid ${(this.facilityAvailability?.total_cottages_available ?? 1) > 0 ? '#a7f3d0' : '#fecaca'}; padding:0.25rem 0.65rem; border-radius:8px; color:${(this.facilityAvailability?.total_cottages_available ?? 1) > 0 ? '#065f46' : '#991b1b'}; font-weight:700;">
                            Cottages: <strong>${step1CottagesAvail} / ${this.facilityAvailability?.total_cottages_count ?? 30} Free</strong> ${(this.facilityAvailability?.total_cottages_available ?? 1) <= 0 ? '⛔ FULL' : ''}
                        </span>
                        <span style="background:${(this.facilityAvailability?.total_rooms_available ?? 1) > 0 ? '#ecfdf5' : '#fef2f2'}; border:1px solid ${(this.facilityAvailability?.total_rooms_available ?? 1) > 0 ? '#a7f3d0' : '#fecaca'}; padding:0.25rem 0.65rem; border-radius:8px; color:${(this.facilityAvailability?.total_rooms_available ?? 1) > 0 ? '#065f46' : '#991b1b'}; font-weight:700;">
                            Rooms: <strong>${step1RoomsAvail} / ${this.facilityAvailability?.total_rooms_count ?? 10} Free</strong> ${(this.facilityAvailability?.total_rooms_available ?? 1) <= 0 ? '⛔ FULL' : ''}
                        </span>
                    </div>
                </div>

                <!-- Booking Category Tabs -->
                <div class="form-group" style="margin-bottom:1.15rem;">
                    <label style="display:block; font-weight:700; color:#0f172a; font-size:0.88rem; margin-bottom:0.5rem;">Select Reservation Type *</label>
                    <div class="segmented-category-control">
                        <button type="button" class="segmented-category-btn ${this.bookingData.category === 'entrance' ? 'active' : ''}" onclick="CustomerApp.selectCategory('entrance')">
                            Passes
                        </button>
                        <button type="button" class="segmented-category-btn ${this.bookingData.category === 'cottage' ? 'active' : ''}" onclick="CustomerApp.selectCategory('cottage')">
                            Cottages
                        </button>
                        <button type="button" class="segmented-category-btn ${this.bookingData.category === 'room' ? 'active' : ''}" onclick="CustomerApp.selectCategory('room')">
                            Rooms
                        </button>
                    </div>
                </div>

                <!-- Official Stay Policy Notice -->
                <div class="booking-policy-card">
                    <div class="booking-policy-icon">
                        <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                    </div>
                    <div class="booking-policy-text">
                        <strong>Guest Reminders:</strong> Free gated on-site parking (head-in parking; keep fire lanes clear). Videoke curfew is 10:00 PM only per Cavite Ordinance. Portable sound systems prohibited for night swim. Strictly NO HARD DRINKS.
                    </div>
                </div>
            `;
            const nextBtnText = this.bookingData.category === 'room'
                ? 'Configure Room Stay &amp; Packages →'
                : (this.bookingData.category === 'cottage' ? 'Configure Cottage Selection →' : 'Configure Passes &amp; Selection →');
            footer.innerHTML = `
                <button class="btn btn-secondary" onclick="CustomerApp.closeBookingModal()">Cancel</button>
                <button class="btn btn-primary" onclick="CustomerApp.goToPassesStep()">${nextBtnText}</button>
            `;
        } else if (this.currentStep === 2) {
            let categoryBody = '';

            if (this.bookingData.category === 'entrance') {
                const cAvailMap = (this.facilityAvailability && this.facilityAvailability.cottages) ? this.facilityAvailability.cottages : {};
                const curAddonAvail = this.bookingData.addon_cottage ? cAvailMap[this.bookingData.addon_cottage] : null;
                if (curAddonAvail && curAddonAvail.available <= 0) {
                    this.bookingData.addon_cottage = '';
                }

                const selectedCottage = (this.bookingData.addon_cottage && this.bookingData.addon_cottage !== 'none')
                    ? this.cottagesList.find(c => c.id === this.bookingData.addon_cottage)
                    : null;

                if (selectedCottage) {
                    this.clampEntranceGuestsToCottageCapacity();
                } else {
                    this.bookingData.adult_qty = 0;
                    this.bookingData.senior_qty = 0;
                    this.bookingData.child_qty = 0;
                }

                const maxCottagePax = selectedCottage ? selectedCottage.pax : 0;
                const adultQty = Math.max(0, parseInt(this.bookingData.adult_qty || 0));
                const seniorQty = Math.max(0, parseInt(this.bookingData.senior_qty || 0));
                const childQty = Math.max(0, parseInt(this.bookingData.child_qty || 0));
                const totalGuestsAssigned = adultQty + seniorQty + childQty;
                const isAtMaxCapacity = selectedCottage ? (totalGuestsAssigned >= maxCottagePax) : true;
                const isGuestLocked = !selectedCottage;

                const adultMax = selectedCottage ? Math.max(0, maxCottagePax - seniorQty - childQty) : 0;
                const seniorMax = selectedCottage ? Math.max(0, maxCottagePax - adultQty - childQty) : 0;
                const childMax = selectedCottage ? Math.max(0, maxCottagePax - adultQty - seniorQty) : 0;

                const btnMinusDisabledStyle = 'width:34px; height:34px; border-radius:8px; border:1px solid #e2e8f0; background:#f1f5f9; color:#94a3b8; font-size:1.1rem; font-weight:700; cursor:not-allowed;';
                const btnEnabledStyle = 'width:34px; height:34px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; font-size:1.1rem; font-weight:700; cursor:pointer;';

                const baseTotalCottagesAvail = (this.facilityAvailability && this.facilityAvailability.total_cottages_available !== undefined)
                    ? parseInt(this.facilityAvailability.total_cottages_available)
                    : 30;
                const totalCottagesCount = (this.facilityAvailability && this.facilityAvailability.total_cottages_count !== undefined)
                    ? parseInt(this.facilityAvailability.total_cottages_count)
                    : 30;
                const displayTotalCottagesAvail = Math.max(0, baseTotalCottagesAvail - (selectedCottage ? 1 : 0));

                categoryBody = `
                    <div style="display:flex; flex-direction:column; gap:0.9rem; margin-bottom:1.25rem;">
                        <!-- Step 1: Mandatory Cottage / Gazebo Selection FIRST -->
                        <div style="background:#f0f9ff; border-radius:12px; padding:1rem; border:1.5px solid ${selectedCottage ? '#38bdf8' : '#f59e0b'};">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem; flex-wrap:wrap; gap:0.3rem;">
                                <label style="font-size:0.85rem; font-weight:700; color:#0369a1; margin:0;">
                                    1. Select Assigned Cottage / Gazebo * (Required Before Assigning Guests)
                                </label>
                                ${this.facilityAvailability && this.facilityAvailability.total_cottages_available !== undefined ? `
                                    <span style="font-size:0.75rem; font-weight:700; color:${baseTotalCottagesAvail > 0 ? '#0369a1' : '#b91c1c'}; background:${baseTotalCottagesAvail > 0 ? '#e0f2fe' : '#fee2e2'}; padding:0.18rem 0.55rem; border-radius:10px; border:1px solid ${baseTotalCottagesAvail > 0 ? '#bae6fd' : '#fca5a5'};">
                                        ${baseTotalCottagesAvail > 0 ? `${displayTotalCottagesAvail} of ${totalCottagesCount} Available` : '⛔ 0 Available (FULLY BOOKED)'}
                                    </span>
                                ` : ''}
                            </div>
                            ${(() => {
                        const isAllAddonSoldOut = (this.facilityAvailability && this.facilityAvailability.total_cottages_available !== undefined && this.facilityAvailability.total_cottages_available <= 0) || (Object.keys(cAvailMap).length > 0 && this.cottagesList.every(c => (cAvailMap[c.id]?.available ?? 1) <= 0));

                        if (isAllAddonSoldOut) {
                            return `
                                        <div style="background:#fee2e2; border:1.5px solid #fca5a5; border-radius:8px; padding:0.75rem 1rem; color:#991b1b; font-size:0.82rem; font-weight:700; display:flex; align-items:center; gap:0.5rem; margin-bottom:0.5rem;">
                                            <span>⛔ All resort cottages and gazebos are FULLY BOOKED for ${this.bookingData.arrival_date} (${totals.shiftLabel}). Please switch date or shift.</span>
                                        </div>
                                    `;
                        }

                        return `
                                    <select class="form-control" onchange="CustomerApp.onAddonCottageChange(this.value);">
                                        <option value="" ${!selectedCottage ? 'selected' : ''}>-- Select a Cottage or Gazebo First (Required) --</option>
                                        ${this.cottagesList.map(c => {
                            const availInfo = cAvailMap[c.id];
                            const availCount = availInfo ? availInfo.available : (c.id === 'small_cottage' ? 10 : (c.id === 'big_gazebo' ? 5 : 3));
                            const totalUnits = availInfo ? availInfo.total_units : (c.id === 'small_cottage' ? 10 : (c.id === 'big_gazebo' ? 5 : 3));
                            const maintCount = availInfo ? (availInfo.maintenance || 0) : 0;
                            const maintReasonText = availInfo ? (availInfo.maintenance_reason_text || '') : '';
                            const isSoldOut = (availCount <= 0);
                            const isThisSelected = Boolean(selectedCottage && selectedCottage.id === c.id);
                            const displayAvailCount = isThisSelected ? Math.max(0, availCount - 1) : availCount;
                            const maintSuffix = maintCount > 0 ? ` • 🔧 ${maintCount} Under Maintenance${maintReasonText ? ' (' + maintReasonText + ')' : ''}` : '';
                            return `
                                                <option value="${c.id}" ${isThisSelected ? 'selected' : ''} ${isSoldOut ? 'disabled style="color:#b91c1c; background:#fee2e2; font-weight:bold;"' : 'style="color:#0f172a; font-weight:600;"'}>
                                                    ${c.name} (${c.pax} Pax) — ₱${c.price.toLocaleString()} ${isSoldOut ? (maintCount >= totalUnits ? `— [🔧 UNDER MAINTENANCE: ${maintReasonText || 'Scheduled Maintenance'}]` : '— [⛔ FULLY BOOKED / 0 AVAILABLE]') : `— [${displayAvailCount} of ${totalUnits} Free${maintSuffix}]`}
                                                </option>
                                            `;
                        }).join('')}
                                    </select>
                                `;
                    })()}
                            <div style="font-size:0.75rem; color:${selectedCottage ? '#0284c7' : '#b45309'}; margin-top:0.4rem; font-weight:600; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.35rem;">
                                <span>${selectedCottage ? `Selected: ${selectedCottage.name} (Max Capacity: ${maxCottagePax} PAX)` : '⚠️ Please select a cottage or gazebo first to enable guest pass assignment.'}</span>
                                ${selectedCottage ? `<span style="background:#e0f2fe; color:#0369a1; padding:0.15rem 0.55rem; border-radius:8px; font-weight:800;">Assigned Guests: ${totalGuestsAssigned} / ${maxCottagePax} PAX</span>` : ''}
                            </div>
                        </div>

                        <!-- Regular Adult Pass -->
                        <div class="pass-qty-row" style="display:flex; justify-content:space-between; align-items:center; padding:1.1rem; background:#f8fafc; border-radius:12px; border:1.5px solid #e2e8f0; ${isGuestLocked ? 'opacity:0.58;' : ''}">
                            <div>
                                <strong style="display:block; font-size:1.05rem; color:#0f172a;">Regular Guest Pass</strong>
                                <span style="font-size:0.82rem; color:#0284c7; font-weight:700;">₱${rates.regularRate.toFixed(2)} / guest &bull; ${rates.tierLabel}</span>
                                <div style="font-size:0.76rem; color:#64748b; margin-top:0.2rem;">Access to all swimming pools, water slides, and lazy river.</div>
                            </div>
                            <div class="qty-picker" style="display:flex; align-items:center; gap:0.5rem;">
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('adult_qty', -1)" ${(isGuestLocked || adultQty <= 0) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>-</button>
                                <input type="number" class="qty-input" min="0" max="${adultMax}" value="${adultQty}" ${isGuestLocked ? 'disabled' : ''} onfocus="this.select()" onchange="CustomerApp.setCount('adult_qty', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}" style="width:58px; height:34px; text-align:center; font-size:1.15rem; font-weight:800; border:1.5px solid #cbd5e1; border-radius:8px; background:${isGuestLocked ? '#f1f5f9' : '#fff'}; color:var(--dark-bg); outline:none; -moz-appearance:textfield;" aria-label="Regular Admission Quantity" />
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('adult_qty', 1)" ${(isGuestLocked || isAtMaxCapacity) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>+</button>
                            </div>
                        </div>

                        <!-- Senior / PWD Pass (20% OFF) -->
                        <div class="pass-qty-row" style="display:flex; justify-content:space-between; align-items:center; padding:1.1rem; background:#fefce8; border-radius:12px; border:1.5px solid #fde047; ${isGuestLocked ? 'opacity:0.58;' : ''}">
                            <div>
                                <strong style="display:block; font-size:1.05rem; color:#854d0e;">Senior Citizen / PWD Pass</strong>
                                <span style="font-size:0.82rem; color:#ca8a04; font-weight:800;">₱${rates.seniorRate.toFixed(2)} (20% Discount)</span>
                                <div style="font-size:0.76rem; color:#713f12; margin-top:0.2rem;">Valid Senior Citizen or PWD ID required at the gate.</div>
                            </div>
                            <div class="qty-picker" style="display:flex; align-items:center; gap:0.5rem;">
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('senior_qty', -1)" ${(isGuestLocked || seniorQty <= 0) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>-</button>
                                <input type="number" class="qty-input" min="0" max="${seniorMax}" value="${seniorQty}" ${isGuestLocked ? 'disabled' : ''} onfocus="this.select()" onchange="CustomerApp.setCount('senior_qty', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}" style="width:58px; height:34px; text-align:center; font-size:1.15rem; font-weight:800; border:1.5px solid #cbd5e1; border-radius:8px; background:${isGuestLocked ? '#f1f5f9' : '#fff'}; color:#854d0e; outline:none; -moz-appearance:textfield;" aria-label="Senior / PWD Quantity" />
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('senior_qty', 1)" ${(isGuestLocked || isAtMaxCapacity) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>+</button>
                            </div>
                        </div>

                        <!-- Children Below 3ft (FREE) -->
                        <div class="pass-qty-row" style="display:flex; justify-content:space-between; align-items:center; padding:1.1rem; background:#f0fdf4; border-radius:12px; border:1.5px solid #86efac; ${isGuestLocked ? 'opacity:0.58;' : ''}">
                            <div>
                                <strong style="display:block; font-size:1.05rem; color:#166534;">Children Below 3 Feet</strong>
                                <span style="font-size:0.82rem; color:#15803d; font-weight:800;">Free Entrance</span>
                                <div style="font-size:0.76rem; color:#14532d; margin-top:0.2rem;">Height verified at the gate upon entry.</div>
                            </div>
                            <div class="qty-picker" style="display:flex; align-items:center; gap:0.5rem;">
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('child_qty', -1)" ${(isGuestLocked || childQty <= 0) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>-</button>
                                <input type="number" class="qty-input" min="0" max="${childMax}" value="${childQty}" ${isGuestLocked ? 'disabled' : ''} onfocus="this.select()" onchange="CustomerApp.setCount('child_qty', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}" style="width:58px; height:34px; text-align:center; font-size:1.15rem; font-weight:800; border:1.5px solid #cbd5e1; border-radius:8px; background:${isGuestLocked ? '#f1f5f9' : '#fff'}; color:#166534; outline:none; -moz-appearance:textfield;" aria-label="Children Below 3 Feet Quantity" />
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('child_qty', 1)" ${(isGuestLocked || isAtMaxCapacity) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>+</button>
                            </div>
                        </div>
                    </div>
                `;
            } else if (this.bookingData.category === 'cottage') {
                const cottageAvailMap = (this.facilityAvailability && this.facilityAvailability.cottages) ? this.facilityAvailability.cottages : {};
                const totalAvailCottages = this.facilityAvailability ? this.facilityAvailability.total_cottages_available : null;
                const totalCountCottages = this.facilityAvailability ? this.facilityAvailability.total_cottages_count : null;

                // Clear selected cottage if current is sold out
                const curAvail = this.bookingData.selected_cottage ? cottageAvailMap[this.bookingData.selected_cottage] : null;
                if (curAvail && curAvail.available <= 0) {
                    this.bookingData.selected_cottage = '';
                }

                const isAllCottagesSoldOut = (totalAvailCottages !== null && totalAvailCottages <= 0) || (Object.keys(cottageAvailMap).length > 0 && this.cottagesList.every(c => (cottageAvailMap[c.id]?.available ?? 1) <= 0));
                const cottage = this.bookingData.selected_cottage ? this.cottagesList.find(c => c.id === this.bookingData.selected_cottage) : null;
                const displayTotalAvailCottages = totalAvailCottages !== null ? Math.max(0, totalAvailCottages - (cottage ? 1 : 0)) : null;

                if (cottage) {
                    this.clampEntranceGuestsToCottageCapacity();
                } else {
                    this.bookingData.adult_qty = 0;
                    this.bookingData.senior_qty = 0;
                    this.bookingData.child_qty = 0;
                    this.bookingData.cottage_guest_count = 0;
                }

                const maxCottagePax = cottage ? cottage.pax : 0;
                const adultQty = Math.max(0, parseInt(this.bookingData.adult_qty || 0));
                const seniorQty = Math.max(0, parseInt(this.bookingData.senior_qty || 0));
                const childQty = Math.max(0, parseInt(this.bookingData.child_qty || 0));
                const totalGuestsAssigned = adultQty + seniorQty + childQty;
                const isAtMaxCapacity = cottage ? (totalGuestsAssigned >= maxCottagePax) : true;
                const isGuestLocked = !cottage;

                const adultMax = cottage ? Math.max(0, maxCottagePax - seniorQty - childQty) : 0;
                const seniorMax = cottage ? Math.max(0, maxCottagePax - adultQty - childQty) : 0;
                const childMax = cottage ? Math.max(0, maxCottagePax - adultQty - seniorQty) : 0;

                const btnMinusDisabledStyle = 'width:34px; height:34px; border-radius:8px; border:1px solid #e2e8f0; background:#f1f5f9; color:#94a3b8; font-size:1.1rem; font-weight:700; cursor:not-allowed;';
                const btnEnabledStyle = 'width:34px; height:34px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; font-size:1.1rem; font-weight:700; cursor:pointer;';

                categoryBody = `
                    <div style="margin-bottom:1.15rem;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem; flex-wrap:wrap; gap:0.4rem;">
                            <label style="display:block; font-size:0.88rem; font-weight:700; color:#0f172a; margin:0;">
                                1. Select Cottage Type (for ${totals.shiftLabel}) * (Required Before Assigning Guests)
                            </label>
                            ${totalAvailCottages !== null ? `
                                <span style="font-size:0.75rem; font-weight:700; padding:0.2rem 0.65rem; border-radius:14px; background:${totalAvailCottages > 0 ? '#ecfdf5' : '#fee2e2'}; color:${totalAvailCottages > 0 ? '#047857' : '#b91c1c'}; border:1px solid ${totalAvailCottages > 0 ? '#a7f3d0' : '#fca5a5'};">
                                    ${totalAvailCottages > 0 ? `${displayTotalAvailCottages} of ${totalCountCottages} Cottages Available` : `⛔ 0 of ${totalCountCottages} Cottages Available (FULLY BOOKED)`}
                                </span>
                            ` : ''}
                        </div>

                        ${isAllCottagesSoldOut ? `
                            <div style="background:#fef2f2; border:2px solid #ef4444; border-radius:12px; padding:1rem 1.25rem; margin-bottom:1rem; color:#991b1b; display:flex; align-items:center; gap:0.85rem;">
                                <div style="width:40px; height:40px; border-radius:50%; background:#fee2e2; border:2px solid #fca5a5; display:flex; align-items:center; justify-content:center; font-size:1.3rem; flex-shrink:0;">
                                    ⛔
                                </div>
                                <div style="flex:1;">
                                    <strong style="display:block; font-size:0.95rem; color:#b91c1c;">All Cottages Are Fully Booked!</strong>
                                    <span style="font-size:0.82rem; color:#7f1d1d; line-height:1.4;">All cottages and gazebos are completely reserved for <strong>${this.bookingData.arrival_date} (${totals.shiftLabel})</strong>. Please click "Change Date / Shift" above to choose another shift or date.</span>
                                </div>
                            </div>
                        ` : ''}

                        <div class="cottage-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.75rem; max-height:360px; overflow-y:auto; padding:0.2rem;">
                            ${this.cottagesList.map(c => {
                    const availInfo = cottageAvailMap[c.id];
                    const availCount = availInfo ? availInfo.available : (c.id === 'small_cottage' ? 10 : (c.id === 'big_gazebo' ? 5 : 3));
                    const totalUnits = availInfo ? availInfo.total_units : (c.id === 'small_cottage' ? 10 : (c.id === 'big_gazebo' ? 5 : 3));
                    const maintCount = availInfo ? (availInfo.maintenance || 0) : 0;
                    const maintReasonText = availInfo ? (availInfo.maintenance_reason_text || '') : '';
                    const isSoldOut = (availCount <= 0);
                    const isSel = (this.bookingData.selected_cottage === c.id) && !isSoldOut;
                    const displayAvailCount = isSel ? Math.max(0, availCount - 1) : availCount;
                    const maintNoticeHtml = (maintCount > 0) ? `
                        <div style="margin-top:0.45rem; background:#fffbeb; border:1px solid #fde68a; border-left:3px solid #f59e0b; border-radius:6px; padding:0.35rem 0.55rem; font-size:0.71rem; color:#92400e; line-height:1.35;">
                            <strong style="color:#b45309; display:block;">🔧 ${maintCount} Unit${maintCount > 1 ? 's' : ''} Under Maintenance:</strong>
                            <span>${this.escapeHtml(maintReasonText || 'Scheduled safety inspection & maintenance')}</span>
                        </div>
                    ` : '';

                    if (isSoldOut) {
                        const isAllMaint = (maintCount >= totalUnits && totalUnits > 0);
                        return `
                                <div class="cottage-card sold-out" onclick="CustomerApp.selectCottage('${c.id}', true)" style="cursor:not-allowed; padding:0.75rem; border-radius:12px; border:2px dashed ${isAllMaint ? '#f59e0b' : '#f87171'}; background:${isAllMaint ? '#fffbeb' : '#fff5f5'}; transition:all 0.2s ease; display:flex; flex-direction:column; justify-content:space-between; position:relative; opacity:0.9;">
                                    <div>
                                        ${c.img ? `<div style="width:100%; height:105px; border-radius:8px; overflow:hidden; margin-bottom:0.55rem; background:#e2e8f0; filter:grayscale(35%);"><img src="${c.img}" alt="${this.escapeHtml(c.name)}" style="width:100%; height:100%; object-fit:cover; display:block;"></div>` : ''}
                                        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.3rem;">
                                            <strong style="font-size:0.95rem; color:${isAllMaint ? '#92400e' : '#991b1b'};">${c.name}</strong>
                                            <span style="background:#fee2e2; color:#991b1b; font-size:0.7rem; font-weight:800; padding:0.15rem 0.5rem; border-radius:12px; white-space:nowrap;">
                                                MAX ${c.pax} PAX
                                            </span>
                                        </div>
                                        <div style="font-size:0.75rem; color:${isAllMaint ? '#78350f' : '#7f1d1d'}; margin:0.3rem 0 0.45rem; line-height:1.35;">${c.desc}</div>
                                        <div style="display:inline-flex; align-items:center; gap:0.25rem; font-size:0.7rem; font-weight:800; color:${isAllMaint ? '#b45309' : '#b91c1c'}; background:${isAllMaint ? '#fef3c7' : '#fef2f2'}; border:1px solid ${isAllMaint ? '#fbbf24' : '#f87171'}; padding:0.15rem 0.5rem; border-radius:8px; margin-bottom:0.4rem;">
                                            ${isAllMaint ? '🔧 Under Maintenance' : `⛔ 0 of ${totalUnits} Available`}
                                        </div>
                                        ${maintNoticeHtml}
                                    </div>
                                    <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px dashed ${isAllMaint ? '#fcd34d' : '#fca5a5'}; padding-top:0.5rem; margin-top:0.4rem;">
                                        <span style="font-size:1rem; font-weight:800; color:#94a3b8; text-decoration:line-through;">₱${c.price.toLocaleString()}</span>
                                        <span style="background:${isAllMaint ? '#d97706' : '#dc2626'}; color:#ffffff; font-size:0.68rem; font-weight:800; padding:0.2rem 0.55rem; border-radius:6px; letter-spacing:0.03em;">${isAllMaint ? 'UNDER MAINTENANCE' : 'FULLY BOOKED'}</span>
                                    </div>
                                </div>
                        `;
                    }

                    return `
                                <div class="cottage-card ${isSel ? 'selected' : ''}" onclick="CustomerApp.selectCottage('${c.id}', false)" style="cursor:pointer; padding:0.75rem; border-radius:12px; border:2px solid ${isSel ? '#0284c7' : '#e2e8f0'}; background:${isSel ? '#f0f9ff' : '#ffffff'}; transition:all 0.2s ease; display:flex; flex-direction:column; justify-content:space-between; box-shadow:${isSel ? '0 4px 12px rgba(2,132,199,0.14)' : '0 1px 3px rgba(15,23,42,0.04)'};">
                                    <div>
                                        ${c.img ? `<div style="width:100%; height:105px; border-radius:8px; overflow:hidden; margin-bottom:0.55rem; background:#f1f5f9;"><img src="${c.img}" alt="${this.escapeHtml(c.name)}" style="width:100%; height:100%; object-fit:cover; display:block;"></div>` : ''}
                                        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.3rem;">
                                            <strong style="font-size:0.95rem; color:#0f172a;">${c.name}</strong>
                                            <span style="background:${isSel ? '#0284c7' : '#f1f5f9'}; color:${isSel ? '#fff' : '#475569'}; font-size:0.7rem; font-weight:700; padding:0.15rem 0.5rem; border-radius:12px; white-space:nowrap;">
                                                👥 Max ${c.pax} PAX
                                            </span>
                                        </div>
                                        <div style="font-size:0.75rem; color:#64748b; margin:0.3rem 0 0.45rem; line-height:1.35;">${c.desc}</div>
                                        <div style="display:inline-flex; align-items:center; gap:0.25rem; font-size:0.7rem; font-weight:700; color:#047857; background:#ecfdf5; border:1px solid #a7f3d0; padding:0.15rem 0.5rem; border-radius:8px; margin-bottom:0.4rem;">
                                            🟢 <strong>${displayAvailCount}</strong> of ${totalUnits} Available
                                        </div>
                                        ${maintNoticeHtml}
                                    </div>
                                    <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px dashed #cbd5e1; padding-top:0.5rem; margin-top:0.4rem;">
                                        <div>
                                            <span style="font-size:1.1rem; font-weight:800; color:#0284c7;">₱${c.price.toLocaleString()}</span>
                                            <span style="font-size:0.68rem; color:#64748b;"> / shift</span>
                                        </div>
                                        ${isSel
                            ? '<span style="background:#0284c7; color:#ffffff; font-size:0.72rem; font-weight:800; padding:0.25rem 0.65rem; border-radius:8px;">✓ Selected</span>'
                            : '<span style="border:1.5px solid #0284c7; color:#0284c7; font-size:0.72rem; font-weight:800; padding:0.22rem 0.65rem; border-radius:8px;">Select</span>'
                        }
                                    </div>
                                </div>
                    `;
                }).join('')}
                        </div>
                    </div>

                    <!-- Guest Passes Assignment for Cottage (Per-Person Entrance Fee Included) -->
                    <div style="display:flex; flex-direction:column; gap:0.85rem; margin-bottom:0.75rem;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem;">
                            <label style="display:block; font-size:0.88rem; font-weight:700; color:#0f172a; margin:0;">
                                2. Assign Guest Passes (Entrance Fee Per Person) *
                            </label>
                            ${cottage ? `
                                <span style="font-size:0.75rem; font-weight:800; background:#e0f2fe; color:#0369a1; padding:0.2rem 0.65rem; border-radius:10px; border:1px solid #bae6fd;">
                                    Assigned Guests: ${totalGuestsAssigned} / ${maxCottagePax} PAX (${cottage.name})
                                </span>
                            ` : `
                                <span style="font-size:0.75rem; font-weight:700; color:#b45309;">
                                    ⚠️ Select a Cottage or Gazebo above to assign guests
                                </span>
                            `}
                        </div>

                        <!-- Regular Adult Pass -->
                        <div class="pass-qty-row" style="display:flex; justify-content:space-between; align-items:center; padding:1.1rem; background:#f8fafc; border-radius:12px; border:1.5px solid #e2e8f0; ${isGuestLocked ? 'opacity:0.58;' : ''}">
                            <div>
                                <strong style="display:block; font-size:1.05rem; color:#0f172a;">Regular Guest Pass</strong>
                                <span style="font-size:0.82rem; color:#0284c7; font-weight:700;">₱${rates.regularRate.toFixed(2)} / guest &bull; ${rates.tierLabel}</span>
                                <div style="font-size:0.76rem; color:#64748b; margin-top:0.2rem;">Access to all swimming pools, water slides, and lazy river.</div>
                            </div>
                            <div class="qty-picker" style="display:flex; align-items:center; gap:0.5rem;">
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('adult_qty', -1)" ${(isGuestLocked || adultQty <= 0) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>-</button>
                                <input type="number" class="qty-input" min="0" max="${adultMax}" value="${adultQty}" ${isGuestLocked ? 'disabled' : ''} onfocus="this.select()" onchange="CustomerApp.setCount('adult_qty', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}" style="width:58px; height:34px; text-align:center; font-size:1.15rem; font-weight:800; border:1.5px solid #cbd5e1; border-radius:8px; background:${isGuestLocked ? '#f1f5f9' : '#fff'}; color:var(--dark-bg); outline:none; -moz-appearance:textfield;" aria-label="Regular Admission Quantity" />
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('adult_qty', 1)" ${(isGuestLocked || isAtMaxCapacity) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>+</button>
                            </div>
                        </div>

                        <!-- Senior / PWD Pass (20% OFF) -->
                        <div class="pass-qty-row" style="display:flex; justify-content:space-between; align-items:center; padding:1.1rem; background:#fefce8; border-radius:12px; border:1.5px solid #fde047; ${isGuestLocked ? 'opacity:0.58;' : ''}">
                            <div>
                                <strong style="display:block; font-size:1.05rem; color:#854d0e;">Senior Citizen / PWD Pass</strong>
                                <span style="font-size:0.82rem; color:#ca8a04; font-weight:800;">₱${rates.seniorRate.toFixed(2)} (20% Discount)</span>
                                <div style="font-size:0.76rem; color:#713f12; margin-top:0.2rem;">Valid Senior Citizen or PWD ID required at the gate.</div>
                            </div>
                            <div class="qty-picker" style="display:flex; align-items:center; gap:0.5rem;">
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('senior_qty', -1)" ${(isGuestLocked || seniorQty <= 0) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>-</button>
                                <input type="number" class="qty-input" min="0" max="${seniorMax}" value="${seniorQty}" ${isGuestLocked ? 'disabled' : ''} onfocus="this.select()" onchange="CustomerApp.setCount('senior_qty', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}" style="width:58px; height:34px; text-align:center; font-size:1.15rem; font-weight:800; border:1.5px solid #cbd5e1; border-radius:8px; background:${isGuestLocked ? '#f1f5f9' : '#fff'}; color:#854d0e; outline:none; -moz-appearance:textfield;" aria-label="Senior / PWD Quantity" />
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('senior_qty', 1)" ${(isGuestLocked || isAtMaxCapacity) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>+</button>
                            </div>
                        </div>

                        <!-- Children Below 3ft (FREE) -->
                        <div class="pass-qty-row" style="display:flex; justify-content:space-between; align-items:center; padding:1.1rem; background:#f0fdf4; border-radius:12px; border:1.5px solid #86efac; ${isGuestLocked ? 'opacity:0.58;' : ''}">
                            <div>
                                <strong style="display:block; font-size:1.05rem; color:#166534;">Children Below 3 Feet</strong>
                                <span style="font-size:0.82rem; color:#15803d; font-weight:800;">Free Entrance</span>
                                <div style="font-size:0.76rem; color:#14532d; margin-top:0.2rem;">Height verified at the gate upon entry.</div>
                            </div>
                            <div class="qty-picker" style="display:flex; align-items:center; gap:0.5rem;">
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('child_qty', -1)" ${(isGuestLocked || childQty <= 0) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>-</button>
                                <input type="number" class="qty-input" min="0" max="${childMax}" value="${childQty}" ${isGuestLocked ? 'disabled' : ''} onfocus="this.select()" onchange="CustomerApp.setCount('child_qty', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();}" style="width:58px; height:34px; text-align:center; font-size:1.15rem; font-weight:800; border:1.5px solid #cbd5e1; border-radius:8px; background:${isGuestLocked ? '#f1f5f9' : '#fff'}; color:#166534; outline:none; -moz-appearance:textfield;" aria-label="Children Below 3 Feet Quantity" />
                                <button type="button" class="btn-qty" onclick="CustomerApp.updateCount('child_qty', 1)" ${(isGuestLocked || isAtMaxCapacity) ? `disabled style="${btnMinusDisabledStyle}"` : `style="${btnEnabledStyle}"`}>+</button>
                            </div>
                        </div>
                    </div>
                `;
            } else if (this.bookingData.category === 'room') {
                const roomAvailMap = (this.facilityAvailability && this.facilityAvailability.rooms) ? this.facilityAvailability.rooms : {};
                const totalAvailRooms = this.facilityAvailability ? this.facilityAvailability.total_rooms_available : null;
                const totalCountRooms = this.facilityAvailability ? this.facilityAvailability.total_rooms_count : null;

                // Clear selected room if current is sold out
                const curRoomAvail = this.bookingData.selected_room ? roomAvailMap[this.bookingData.selected_room] : null;
                if (curRoomAvail && curRoomAvail.available <= 0) {
                    this.bookingData.selected_room = '';
                }

                const isAllRoomsSoldOut = (totalAvailRooms !== null && totalAvailRooms <= 0) || (Object.keys(roomAvailMap).length > 0 && this.roomsList.every(r => (roomAvailMap[r.id]?.available ?? 1) <= 0));
                const room = this.bookingData.selected_room ? this.roomsList.find(r => r.id === this.bookingData.selected_room) : null;
                const displayTotalAvailRooms = totalAvailRooms !== null ? Math.max(0, totalAvailRooms - (room ? 1 : 0)) : null;
                this.bookingData.extra_person_qty = 0;
                const is22 = (this.bookingData.room_duration === '22hrs');

                categoryBody = `
                    <!-- Free Entrance Included Highlight -->
                    <div style="background:linear-gradient(135deg, #0284c7, #0369a1); color:#fff; padding:0.85rem 1.25rem; border-radius:12px; margin-bottom:1rem; display:flex; align-items:center; gap:0.75rem;">
                        <div style="width:36px; height:36px; border-radius:8px; background:rgba(255,255,255,0.2); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"></path></svg>
                        </div>
                        <div>
                            <strong style="display:block; font-size:0.95rem;">FREE ENTRANCE INCLUDED!</strong>
                            <span style="font-size:0.8rem; opacity:0.95;">All registered room guests receive complimentary waterpark admission passes (${room ? room.freeEntrance : '2–12'} passes included).</span>
                        </div>
                    </div>

                    <!-- Duration Switcher -->
                    <div style="margin-bottom:1.1rem;">
                        <label style="display:block; font-size:0.88rem; font-weight:700; color:#0f172a; margin-bottom:0.4rem;">Select Stay Duration *</label>
                        <div class="room-duration-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
                            <button type="button" class="btn ${!is22 ? 'btn-primary' : 'btn-outline'}" onclick="CustomerApp.selectRoomDuration('10hrs')" style="padding:0.75rem; font-size:0.85rem; border-radius:10px;">
                                10 Hours Stay (${isNight ? '7pm–5am' : '7am–5pm'})
                            </button>
                            <button type="button" class="btn ${is22 ? 'btn-primary' : 'btn-outline'}" onclick="CustomerApp.selectRoomDuration('22hrs')" style="padding:0.75rem; font-size:0.85rem; border-radius:10px;">
                                22 Hours (Overnight Stay)
                            </button>
                        </div>
                    </div>

                    <!-- Room Cards Header -->
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem; flex-wrap:wrap; gap:0.4rem;">
                        <label style="display:block; font-size:0.88rem; font-weight:700; color:#0f172a; margin:0;">
                            1. Select Room Accommodation * (Required Before Assigning Guests)
                        </label>
                        ${totalAvailRooms !== null ? `
                            <span style="font-size:0.75rem; font-weight:700; padding:0.2rem 0.65rem; border-radius:14px; background:${totalAvailRooms > 0 ? '#ecfdf5' : '#fee2e2'}; color:${totalAvailRooms > 0 ? '#047857' : '#b91c1c'}; border:1px solid ${totalAvailRooms > 0 ? '#a7f3d0' : '#fca5a5'};">
                                ${totalAvailRooms > 0 ? `${displayTotalAvailRooms} of ${totalCountRooms} Rooms Available` : `⛔ 0 of ${totalCountRooms} Rooms Available (FULLY BOOKED)`}
                            </span>
                        ` : ''}
                    </div>

                    ${isAllRoomsSoldOut ? `
                        <div style="background:#fef2f2; border:2px solid #ef4444; border-radius:12px; padding:1rem 1.25rem; margin-bottom:1rem; color:#991b1b; display:flex; align-items:center; gap:0.85rem;">
                            <div style="width:40px; height:40px; border-radius:50%; background:#fee2e2; border:2px solid #fca5a5; display:flex; align-items:center; justify-content:center; font-size:1.3rem; flex-shrink:0;">
                                ⛔
                            </div>
                            <div style="flex:1;">
                                <strong style="display:block; font-size:0.95rem; color:#b91c1c;">All Rooms Are Fully Booked!</strong>
                                <span style="font-size:0.82rem; color:#7f1d1d; line-height:1.4;">All rooms are completely booked for <strong>${this.bookingData.arrival_date} (${is22 ? '22 Hours Overnight' : totals.shiftLabel})</strong>. Please change date or duration above.</span>
                            </div>
                        </div>
                    ` : ''}

                    <!-- Room Selection Cards -->
                    <div class="room-grid" style="display:flex; flex-direction:column; gap:0.85rem; margin-bottom:1rem;">
                        ${this.roomsList.map(r => {
                    const isSel = (this.bookingData.selected_room === r.id);
                    const price = is22 ? r.price22hr : r.price10hr;
                    const rMax = r.maxPax || r.pax;
                    const availInfo = roomAvailMap[r.id];
                    const availCount = availInfo ? availInfo.available : (r.id === 'barkada' ? 2 : 4);
                    const totalUnits = availInfo ? availInfo.total_units : (r.id === 'barkada' ? 2 : 4);
                    const maintCount = availInfo ? (availInfo.maintenance || 0) : 0;
                    const maintReasonText = availInfo ? (availInfo.maintenance_reason_text || '') : '';
                    const isSoldOut = (availCount <= 0);
                    const displayAvailCount = isSel ? Math.max(0, availCount - 1) : availCount;
                    const maintNoticeHtml = (maintCount > 0) ? `
                        <div style="margin-top:0.45rem; background:#fffbeb; border:1px solid #fde68a; border-left:3px solid #f59e0b; border-radius:6px; padding:0.35rem 0.6rem; font-size:0.72rem; color:#92400e; line-height:1.35;">
                            <strong style="color:#b45309;">🔧 ${maintCount} Room${maintCount > 1 ? 's' : ''} Under Maintenance:</strong>
                            <span>${this.escapeHtml(maintReasonText || 'Scheduled safety inspection & maintenance')}</span>
                        </div>
                    ` : '';

                    if (isSoldOut) {
                        const isAllMaint = (maintCount >= totalUnits && totalUnits > 0);
                        return `
                            <div class="room-card sold-out" onclick="CustomerApp.selectRoom('${r.id}', true)" style="cursor:not-allowed; padding:1rem; border-radius:14px; border:2px dashed ${isAllMaint ? '#f59e0b' : '#f87171'}; background:${isAllMaint ? '#fffbeb' : '#fff5f5'}; transition:all 0.2s ease; display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap; opacity:0.9;">
                                ${r.img ? `<div style="width:110px; height:85px; border-radius:10px; overflow:hidden; flex-shrink:0; background:#e2e8f0; filter:grayscale(35%);"><img src="${r.img}" alt="${this.escapeHtml(r.name)}" style="width:100%; height:100%; object-fit:cover; display:block;"></div>` : ''}
                                <div style="flex:1; min-width:190px;">
                                    <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.25rem; flex-wrap:wrap;">
                                        <strong style="font-size:1.05rem; color:${isAllMaint ? '#92400e' : '#991b1b'};">🛏️ ${r.name}</strong>
                                        <span style="background:${isAllMaint ? '#d97706' : '#dc2626'}; color:#fff; font-size:0.68rem; font-weight:800; padding:0.15rem 0.55rem; border-radius:10px; letter-spacing:0.03em;">
                                            ${isAllMaint ? 'UNDER MAINTENANCE' : 'FULLY BOOKED'}
                                        </span>
                                    </div>
                                    <p style="font-size:0.8rem; color:${isAllMaint ? '#78350f' : '#7f1d1d'}; margin:0 0 0.45rem; line-height:1.4;">${r.desc}</p>
                                    <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
                                        <span style="background:#fee2e2; color:#991b1b; font-size:0.72rem; font-weight:700; padding:0.2rem 0.6rem; border-radius:12px;">
                                            👥 Base: ${r.pax} Guests (Max Fit: ${rMax} PAX)
                                        </span>
                                        <span style="display:inline-flex; align-items:center; gap:0.25rem; font-size:0.72rem; font-weight:800; color:${isAllMaint ? '#b45309' : '#b91c1c'}; background:${isAllMaint ? '#fef3c7' : '#fef2f2'}; border:1px solid ${isAllMaint ? '#fbbf24' : '#f87171'}; padding:0.2rem 0.6rem; border-radius:12px;">
                                            ${isAllMaint ? '🔧 Under Maintenance' : `⛔ 0 of ${totalUnits} Available`}
                                        </span>
                                    </div>
                                    ${maintNoticeHtml}
                                </div>
                                <div style="text-align:right;">
                                    <div style="font-size:1.25rem; font-weight:800; color:#94a3b8; text-decoration:line-through; font-family:'Outfit',sans-serif;">₱${price.toLocaleString()}</div>
                                    <div style="font-size:0.72rem; color:${isAllMaint ? '#b45309' : '#b91c1c'}; font-weight:700;">Unavailable</div>
                                </div>
                            </div>
                        `;
                    }

                    return `
                            <div class="room-card ${isSel ? 'selected' : ''}" onclick="CustomerApp.selectRoom('${r.id}', false)" style="cursor:pointer; padding:1rem; border-radius:14px; border:2px solid ${isSel ? '#0284c7' : '#e2e8f0'}; background:${isSel ? '#f0f9ff' : '#ffffff'}; transition:all 0.2s ease; display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap; box-shadow:${isSel ? '0 6px 16px rgba(2,132,199,0.14)' : '0 2px 6px rgba(15,23,42,0.04)'};">
                                ${r.img ? `<div style="width:110px; height:85px; border-radius:10px; overflow:hidden; flex-shrink:0; background:#f1f5f9;"><img src="${r.img}" alt="${this.escapeHtml(r.name)}" style="width:100%; height:100%; object-fit:cover; display:block;"></div>` : ''}
                                <div style="flex:1; min-width:190px;">
                                    <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.25rem; flex-wrap:wrap;">
                                        <strong style="font-size:1.05rem; color:#0f172a;">🛏️ ${r.name}</strong>
                                        ${isSel ? '<span style="background:#0284c7; color:#fff; font-size:0.68rem; font-weight:800; padding:0.15rem 0.55rem; border-radius:10px;">✓ SELECTED</span>' : ''}
                                    </div>
                                    <p style="font-size:0.8rem; color:#64748b; margin:0 0 0.5rem; line-height:1.4;">${r.desc}</p>
                                    <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
                                        <span style="background:${isSel ? '#0284c7' : '#e0f2fe'}; color:${isSel ? '#fff' : '#0369a1'}; font-size:0.72rem; font-weight:700; padding:0.2rem 0.6rem; border-radius:12px;">
                                            👥 Base: ${r.pax} Guests (Max Fit: ${rMax} PAX)
                                        </span>
                                        <span style="background:#ecfdf5; color:#047857; font-size:0.72rem; font-weight:700; padding:0.2rem 0.6rem; border-radius:12px;">
                                            🎟️ ${r.pax} Free Entrance Passes
                                        </span>
                                        <span style="display:inline-flex; align-items:center; gap:0.25rem; font-size:0.72rem; font-weight:700; color:#047857; background:#ecfdf5; border:1px solid #a7f3d0; padding:0.2rem 0.6rem; border-radius:12px;">
                                            🟢 <strong>${displayAvailCount}</strong> of ${totalUnits} Available
                                        </span>
                                    </div>
                                    ${maintNoticeHtml}
                                </div>
                                <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:0.35rem;">
                                    <div>
                                        <div style="font-size:1.35rem; font-weight:800; color:#0284c7; font-family:'Outfit',sans-serif; line-height:1.1;">₱${price.toLocaleString()}</div>
                                        <div style="font-size:0.72rem; color:#64748b; font-weight:600;">${is22 ? '22 Hours Overnight' : '10 Hours Stay'}</div>
                                    </div>
                                    <span style="padding:0.32rem 0.8rem; border-radius:8px; font-size:0.74rem; font-weight:800; border:1.5px solid #0284c7; background:${isSel ? '#0284c7' : '#ffffff'}; color:${isSel ? '#ffffff' : '#0284c7'};">
                                        ${isSel ? '✓ Selected' : 'Select Room'}
                                    </span>
                                </div>
                            </div>
                    `;
                }).join('')}
                    </div>
                `;
            }

            // Check if Step 2 selection is valid or blocked
            let isStep2Blocked = false;
            let blockedReason = '';

            const cAvailMap = (this.facilityAvailability && this.facilityAvailability.cottages) ? this.facilityAvailability.cottages : {};
            const rAvailMap = (this.facilityAvailability && this.facilityAvailability.rooms) ? this.facilityAvailability.rooms : {};

            if (this.bookingData.category === 'cottage') {
                const totalAvail = this.facilityAvailability ? this.facilityAvailability.total_cottages_available : null;
                const isAllSoldOut = (totalAvail !== null && totalAvail <= 0) || (Object.keys(cAvailMap).length > 0 && this.cottagesList.every(c => (cAvailMap[c.id]?.available ?? 1) <= 0));
                if (isAllSoldOut) {
                    isStep2Blocked = true;
                    blockedReason = 'All cottages are fully booked for this date and shift. Please select another date or shift.';
                } else if (!this.bookingData.selected_cottage) {
                    isStep2Blocked = true;
                    blockedReason = 'Please select a cottage first before assigning guests.';
                } else {
                    const selAvail = cAvailMap[this.bookingData.selected_cottage];
                    if (selAvail && selAvail.available <= 0) {
                        isStep2Blocked = true;
                        blockedReason = `The selected cottage (${selAvail.name}) is fully booked for this shift.`;
                    } else if ((parseInt(this.bookingData.adult_qty || 0) + parseInt(this.bookingData.senior_qty || 0) + parseInt(this.bookingData.child_qty || 0)) <= 0) {
                        isStep2Blocked = true;
                        blockedReason = 'Please add at least 1 guest pass.';
                    }
                }
            } else if (this.bookingData.category === 'room') {
                const totalAvail = this.facilityAvailability ? this.facilityAvailability.total_rooms_available : null;
                const isAllSoldOut = (totalAvail !== null && totalAvail <= 0) || (Object.keys(rAvailMap).length > 0 && this.roomsList.every(r => (rAvailMap[r.id]?.available ?? 1) <= 0));
                if (isAllSoldOut) {
                    isStep2Blocked = true;
                    blockedReason = 'All rooms are fully booked for this date and duration. Please select another date or duration.';
                } else if (!this.bookingData.selected_room) {
                    isStep2Blocked = true;
                    blockedReason = 'Please select a room first before assigning guests.';
                } else {
                    const selRoomAvail = rAvailMap[this.bookingData.selected_room];
                    if (selRoomAvail && selRoomAvail.available <= 0) {
                        isStep2Blocked = true;
                        blockedReason = `The selected room (${selRoomAvail.name}) is fully booked.`;
                    }
                }
            } else if (this.bookingData.category === 'entrance') {
                const totalAvail = this.facilityAvailability ? this.facilityAvailability.total_cottages_available : null;
                const isAllSoldOut = (totalAvail !== null && totalAvail <= 0) || (Object.keys(cAvailMap).length > 0 && this.cottagesList.every(c => (cAvailMap[c.id]?.available ?? 1) <= 0));
                if (isAllSoldOut) {
                    isStep2Blocked = true;
                    blockedReason = 'All cottages are fully booked. An assigned cottage is required for entrance passes.';
                } else if (!this.bookingData.addon_cottage || this.bookingData.addon_cottage === 'none') {
                    isStep2Blocked = true;
                    blockedReason = 'Please select an assigned cottage or gazebo first before assigning guests.';
                } else {
                    const addonAvail = cAvailMap[this.bookingData.addon_cottage];
                    if (addonAvail && addonAvail.available <= 0) {
                        isStep2Blocked = true;
                        blockedReason = `The assigned cottage (${addonAvail.name}) is fully booked.`;
                    } else if ((parseInt(this.bookingData.adult_qty || 0) + parseInt(this.bookingData.senior_qty || 0) + parseInt(this.bookingData.child_qty || 0)) <= 0) {
                        isStep2Blocked = true;
                        blockedReason = 'Please add at least 1 guest pass.';
                    }
                }
            }

            body.innerHTML = `
                <div class="step-header-box" style="margin-bottom:0.85rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.35rem;">
                        <span class="step-badge">Step 2 of 4</span>
                        <span style="font-size:0.75rem; font-weight:800; padding:0.25rem 0.75rem; border-radius:20px; background:#e0f2fe; color:#0369a1; border:1px solid #7dd3fc; letter-spacing:0.04em;">
                            ${this.bookingData.category.toUpperCase()} SELECTION
                        </span>
                    </div>
                    <h4 class="step-heading">Choose Quantities &amp; Packages</h4>
                    <p class="step-subheading">Select your passes or facility specifications.</p>
                </div>

                <div style="font-size:0.82rem; color:#475569; margin-bottom:1rem; background:#f8fafc; padding:0.6rem 0.9rem; border-radius:10px; border:1px solid #e2e8f0; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.4rem;">
                    <div>
                        <span style="color:#64748b;">Schedule:</span>
                        <strong style="color:#0f172a; margin-left:0.25rem;">${this.escapeHtml(this.bookingData.amenity_type)}</strong>
                    </div>
                    <button type="button" onclick="CustomerApp.setStep(1)" style="background:none; border:none; color:var(--primary); font-size:0.8rem; font-weight:700; cursor:pointer; text-decoration:underline;">
                        Change Date / Shift
                    </button>
                </div>

                ${categoryBody}

                <!-- Live Itemized Computation Breakdown & Required Downpayment Table -->
                <div style="margin-top:1.25rem; background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:14px; overflow:hidden; box-shadow:0 4px 12px rgba(15,23,42,0.04);">
                    <div style="background:linear-gradient(135deg, #0f172a, #1e293b); color:#ffffff; padding:0.65rem 1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
                        <span style="font-size:0.78rem; font-weight:800; text-transform:uppercase; letter-spacing:0.05em;">📊 Itemized Computation &amp; Downpayment Breakdown</span>
                        <span style="font-size:0.75rem; background:rgba(56,189,248,0.2); color:#38bdf8; padding:2px 8px; border-radius:20px; font-weight:700;">Total Party: ${totals.guestCount} Person(s)</span>
                    </div>
                    <div style="padding:0.85rem 1rem;">
                        ${(totals.lineItems && totals.lineItems.length > 0) ? `
                            <table style="width:100%; border-collapse:collapse; font-size:0.82rem; margin-bottom:0.65rem;">
                                <thead>
                                    <tr style="border-bottom:1px solid #e2e8f0; color:#64748b; text-transform:uppercase; font-size:0.7rem;">
                                        <th style="text-align:left; padding:0.3rem 0;">Item / Description</th>
                                        <th style="text-align:center; padding:0.3rem 0.5rem;">Qty × Rate</th>
                                        <th style="text-align:right; padding:0.3rem 0;">Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${totals.lineItems.map(li => `
                                        <tr style="border-bottom:1px dashed #e2e8f0;">
                                            <td style="padding:0.4rem 0; color:#0f172a; font-weight:600;">${this.escapeHtml(li.label)}</td>
                                            <td style="padding:0.4rem 0.5rem; text-align:center; color:#475569; font-family:monospace;">${this.escapeHtml(li.qtyDesc)}</td>
                                            <td style="padding:0.4rem 0; text-align:right; color:#0f172a; font-weight:700;">${this.escapeHtml(li.amount)}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        ` : `
                            <div style="font-size:0.82rem; color:#64748b; padding:0.35rem 0;">Select a facility and guest count above to view itemized computation.</div>
                        `}
                        <div style="border-top:1.5px solid #cbd5e1; padding-top:0.6rem; display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:0.65rem;">
                            <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:0.55rem 0.75rem;">
                                <span style="font-size:0.7rem; color:#64748b; text-transform:uppercase; font-weight:700; display:block;">Gross Total (100%)</span>
                                <strong style="font-size:1.15rem; color:#0f172a;">₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                            </div>
                            <div style="background:#eef2ff; border:1.5px solid #c7d2fe; border-radius:10px; padding:0.55rem 0.75rem;">
                                <span style="font-size:0.7rem; color:#4338ca; text-transform:uppercase; font-weight:800; display:block;">Required 50% Downpayment</span>
                                <strong style="font-size:1.15rem; color:#4f46e5;">₱${(totals.downpaymentRequired || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                            </div>
                            <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:10px; padding:0.55rem 0.75rem;">
                                <span style="font-size:0.7rem; color:#92400e; text-transform:uppercase; font-weight:700; display:block;">50% Balance at Counter</span>
                                <strong style="font-size:1.15rem; color:#b45309;">₱${(totals.remainingBalance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            footer.innerHTML = `
                <button class="btn btn-secondary" onclick="CustomerApp.setStep(1)">← Back to Date &amp; Shift</button>
                <button class="btn btn-primary" onclick="CustomerApp.goToGuestDetailsStep()" ${isStep2Blocked ? `disabled style="opacity:0.45; cursor:not-allowed;" title="${blockedReason}"` : ''}>Guest Details →</button>
            `;
        } else if (this.currentStep === 3) {
            const authNotice = `
                <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:10px; padding:0.75rem 1rem; margin-bottom:1.15rem; font-size:0.85rem; color:#15803d; display:flex; align-items:center; gap:0.6rem;">
                    <div style="color:#15803d;">
                        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    </div>
                    <div>
                        <strong>Verified Customer Account:</strong> ${this.escapeHtml(this.currentCustomer ? (this.currentCustomer.full_name || this.currentCustomer.first_name) : '')} 
                        <span style="color:#166534; font-size:0.8rem;">(${this.escapeHtml(this.currentCustomer ? (this.currentCustomer.email || this.currentCustomer.phone || '') : '')})</span>
                    </div>
                </div>
            `;

            body.innerHTML = `
                <div class="step-header-box" style="margin-bottom:1rem;">
                    <span class="step-badge">Step 3 of 4</span>
                    <h4 class="step-heading">Contact &amp; Lead Guest Information</h4>
                    <p class="step-subheading">Enter the primary guest contact for booking confirmation and digital passes.</p>
                </div>
                ${authNotice}

                <div class="form-group" style="margin-bottom:1rem;">
                    <label style="display:block; font-weight:700; font-size:0.88rem; margin-bottom:0.4rem; color:#0f172a;">Lead Guest Name *</label>
                    <input type="text" class="form-control" id="step3Name" value="${this.escapeHtml(this.bookingData.guest_name)}" placeholder="Enter your full name" required style="border-radius:10px; padding:0.75rem 1rem; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a;">
                </div>

                <div class="form-row" style="margin-bottom:1rem;">
                    <div class="form-group">
                        <label style="display:block; font-weight:700; font-size:0.88rem; margin-bottom:0.4rem; color:#0f172a;">Mobile Contact Number * <small style="font-size:0.75rem; color:#64748b; font-weight:normal;">(11 digits)</small></label>
                        <input type="tel" class="form-control" id="step3Phone" value="${this.escapeHtml(this.bookingData.contact_number)}" placeholder="09171234567" maxlength="11" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,11)" required style="border-radius:10px; padding:0.75rem 1rem; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a;">
                    </div>
                    <div class="form-group">
                        <label style="display:block; font-weight:700; font-size:0.88rem; margin-bottom:0.4rem; color:#0f172a;">Email Address (For ticket copy)</label>
                        <input type="email" class="form-control" id="step3Email" value="${this.escapeHtml(this.bookingData.email)}" placeholder="name@example.com" style="border-radius:10px; padding:0.75rem 1rem; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a;">
                    </div>
                </div>

                <div class="form-group">
                    <label style="display:block; font-weight:700; font-size:0.88rem; margin-bottom:0.4rem; color:#0f172a;">Special Requests / Notes (Optional)</label>
                    <textarea class="form-control" rows="2" id="step3Notes" placeholder="Senior Citizen ID numbers, estimated arrival time, food inquiries..." style="border-radius:10px; padding:0.75rem 1rem; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a;">${this.escapeHtml(this.bookingData.notes)}</textarea>
                </div>
            `;
            footer.innerHTML = `
                <button class="btn btn-secondary" onclick="CustomerApp.setStep(2)">← Back to Passes</button>
                <button class="btn btn-primary" onclick="CustomerApp.validateStep3AndProceed()">Summary &amp; Payment Options →</button>
            `;
        } else if (this.currentStep === 4) {
            this.selectedPaymentMethod = 'GCash';
            const downpaymentAmt = Math.round(totals.total * 0.5 * 100) / 100;
            const balanceAmt = Math.round((totals.total - downpaymentAmt) * 100) / 100;
            const isPlanFull = (this.selectedPaymentPlan === 'full');

            body.innerHTML = `
                <div class="step-header-box" style="margin-bottom:1rem;">
                    <span class="step-badge">Step 4 of 4</span>
                    <h4 class="step-heading">Reservation Summary &amp; Payment</h4>
                    <p class="step-subheading">Review your visit details and select your payment option.</p>
                </div>
                <div style="background:#f8fafc; border-radius:12px; padding:1.15rem 1.25rem; border:1px solid #e2e8f0; margin-bottom:1.15rem;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem; font-size:0.9rem;">
                        <span>Visit Date:</span>
                        <strong>${this.bookingData.arrival_date} (${this.bookingData.visit_time})</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem; font-size:0.9rem;">
                        <span>Package Reserved:</span>
                        <strong>${this.escapeHtml(this.bookingData.amenity_type)}</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem; font-size:0.9rem;">
                        <span>Lead Guest:</span>
                        <strong>${this.escapeHtml(this.bookingData.guest_name)}</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem; font-size:0.9rem;">
                        <span>Contact Number:</span>
                        <strong>${this.escapeHtml(this.bookingData.contact_number)}</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem; font-size:0.9rem;">
                        <span>Guest Count:</span>
                        <strong>${totals.guestCount} Person(s)</strong>
                    </div>
                    
                    <div style="margin-top:0.75rem; padding-top:0.75rem; border-top:1px dashed #cbd5e1;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
                            <span style="font-size:0.78rem; font-weight:800; color:#0f172a; text-transform:uppercase; letter-spacing:0.04em;">📊 Itemized Computation Breakdown</span>
                            <span style="font-size:0.72rem; color:#0284c7; font-weight:700;">Pricing Transparency</span>
                        </div>
                        <table style="width:100%; border-collapse:collapse; font-size:0.82rem; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; overflow:hidden;">
                            <thead>
                                <tr style="background:#f1f5f9; color:#475569; font-size:0.7rem; text-transform:uppercase;">
                                    <th style="text-align:left; padding:0.45rem 0.65rem;">Item / Description</th>
                                    <th style="text-align:center; padding:0.45rem 0.5rem;">Qty × Unit Rate</th>
                                    <th style="text-align:right; padding:0.45rem 0.65rem;">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${(totals.lineItems && totals.lineItems.length > 0) ? totals.lineItems.map(li => `
                                    <tr style="border-top:1px solid #f1f5f9;">
                                        <td style="padding:0.45rem 0.65rem; color:#0f172a; font-weight:600;">${this.escapeHtml(li.label)}</td>
                                        <td style="padding:0.45rem 0.5rem; text-align:center; color:#475569; font-family:monospace;">${this.escapeHtml(li.qtyDesc)}</td>
                                        <td style="padding:0.45rem 0.65rem; text-align:right; color:#0f172a; font-weight:700;">${this.escapeHtml(li.amount)}</td>
                                    </tr>
                                `).join('') : totals.itemsBreakdown.map(item => `
                                    <tr style="border-top:1px solid #f1f5f9;">
                                        <td colspan="3" style="padding:0.45rem 0.65rem; color:#334155;">${this.escapeHtml(item)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>

                    <hr style="margin:0.75rem 0; border:none; border-top:1px dashed #cbd5e1;">
                    <div style="display:flex; justify-content:space-between; font-size:1.08rem; font-weight:800; color:#0f172a; margin-bottom:0.35rem;">
                        <span>Total Package Price (100%):</span>
                        <span style="color:#0284c7;">₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:0.9rem; font-weight:700; color:#4338ca; background:#eef2ff; padding:0.4rem 0.65rem; border-radius:8px; border:1px solid #c7d2fe; margin-bottom:0.3rem;">
                        <span>Required 50% Downpayment (To Secure Slot):</span>
                        <span>₱${downpaymentAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:0.86rem; font-weight:700; color:#92400e; background:#fffbeb; padding:0.38rem 0.65rem; border-radius:8px; border:1px solid #fde68a;">
                        <span>Remaining 50% Balance (Payable at Counter):</span>
                        <span>₱${balanceAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div style="margin-top:0.55rem; padding:0.5rem 0.65rem; background:#fff1f2; border:1px solid #fecdd3; border-radius:8px; font-size:0.76rem; color:#9f1239; line-height:1.4;">
                        <strong>🔒 Strict Resort Financial Policies:</strong><br>
                        • <strong>2-Hour Grace Period Automation:</strong> Unverified or unpaid reservations are automatically cancelled after 2 hours.<br>
                        • <strong>Non-Refundable / Non-Cancellable Fully Paid Status:</strong> All payments are non-refundable, and 100% fully paid bookings are permanently locked against cancellation.
                    </div>
                </div>

                <!-- Payment Plan Selection -->
                <div style="margin-bottom:0.85rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
                        <label style="display:block; font-weight:700; font-size:0.88rem; color:#0f172a; margin:0;">Select GCash Payment Option *</label>
                        <span style="font-size:0.72rem; color:#0057e7; background:#dbeafe; padding:0.18rem 0.6rem; border-radius:12px; font-weight:800;">Official GCash / InstaPay QR</span>
                    </div>

                    <!-- Option 1: 50% Downpayment (Recommended) -->
                    <label id="planCardDownpayment" class="pay-method-card" style="display:flex; align-items:center; gap:0.85rem; padding:0.85rem 1rem; border:2px solid ${!isPlanFull ? '#6366f1' : '#e2e8f0'}; background:${!isPlanFull ? '#f5f3ff' : '#f8fafc'}; border-radius:12px; cursor:pointer; margin-bottom:0.55rem; transition:all 0.2s;" onclick="CustomerApp.selectPaymentPlan('downpayment')">
                        <input type="radio" name="bookingPaymentPlan" id="radioPlanDownpayment" value="downpayment" ${!isPlanFull ? 'checked' : ''} style="accent-color:#4f46e5; cursor:pointer;" onchange="CustomerApp.selectPaymentPlan('downpayment')">
                        <div style="flex:1;">
                            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.35rem;">
                                <strong style="color:#3730a3; font-size:0.95rem;">Pay 50% Downpayment (Recommended)</strong>
                                <span style="background:#e0e7ff; color:#4338ca; font-size:0.75rem; font-weight:800; padding:0.18rem 0.55rem; border-radius:14px;">₱${downpaymentAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })} NOW</span>
                            </div>
                            <div style="font-size:0.79rem; color:#4f46e5; margin-top:0.2rem; line-height:1.35;">
                                Secures your slot (includes 2-hr late arrival hold). Balance of ₱${balanceAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })} is paid upon arrival.
                            </div>
                        </div>
                    </label>

                    <!-- Option 2: 100% Full Payment -->
                    <label id="planCardFull" class="pay-method-card" style="display:flex; align-items:center; gap:0.85rem; padding:0.85rem 1rem; border:2px solid ${isPlanFull ? '#16a34a' : '#e2e8f0'}; background:${isPlanFull ? '#f0fdf4' : '#f8fafc'}; border-radius:12px; cursor:pointer; transition:all 0.2s;" onclick="CustomerApp.selectPaymentPlan('full')">
                        <input type="radio" name="bookingPaymentPlan" id="radioPlanFull" value="full" ${isPlanFull ? 'checked' : ''} style="accent-color:#16a34a; cursor:pointer;" onchange="CustomerApp.selectPaymentPlan('full')">
                        <div style="flex:1;">
                            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.35rem;">
                                <strong style="color:#334155; font-size:0.95rem;">Pay Full 100% Amount (Express VIP Entry)</strong>
                                <span style="background:#e2e8f0; color:#475569; font-size:0.75rem; font-weight:800; padding:0.18rem 0.55rem; border-radius:14px;">₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })} FULL</span>
                            </div>
                            <div style="font-size:0.79rem; color:#64748b; margin-top:0.2rem; line-height:1.35;">
                                Settle 100% online now for express check-in with zero remaining balance.
                            </div>
                        </div>
                    </label>
                </div>

                <!-- Corkage Fees & Outside Item Regulations Advisory Card -->
                ${(() => {
                    const ck = (typeof window !== 'undefined' && window.COCO_PRICING && window.COCO_PRICING.corkages) ? window.COCO_PRICING.corkages : {};
                    const speakerFee = (ck.speaker && ck.speaker.price_display) ? ck.speaker.price_display : '₱100 – ₱300';
                    const riceFee = (ck.rice_cooker && ck.rice_cooker.price_display) ? ck.rice_cooker.price_display : '₱150 – ₱200';
                    const kettleFee = (ck.kettle && ck.kettle.price_display) ? ck.kettle.price_display : '₱150';
                    const fanFee = (ck.fan && ck.fan.price_display) ? ck.fan.price_display : '₱100 – ₱200';
                    return `
                <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:14px; padding:0.95rem 1.1rem; margin-bottom:0.85rem; box-shadow:0 2px 10px rgba(15,23,42,0.03);">
                    <div style="padding-bottom:0.55rem; margin-bottom:0.65rem; border-bottom:1px solid #f1f5f9;">
                        <strong style="display:block; font-size:0.9rem; color:#0f172a; font-family:'Outfit',sans-serif;">Corkage Fees &amp; Outside Item Regulations</strong>
                        <span style="font-size:0.75rem; color:#64748b;">Standard gate corkage rates for outside appliances and beverages:</span>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0.85rem; font-size:0.79rem;">
                        <div>
                            <div style="font-weight:700; color:#0284c7; margin-bottom:0.3rem; font-size:0.8rem;">Electrical Appliances</div>
                            <div style="display:flex; justify-content:space-between; padding:0.25rem 0; border-bottom:1px solid #f8fafc; color:#334155;">
                                <span>Portable Speaker</span><strong style="color:#0f172a;">${this.escapeHtml(speakerFee)}</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between; padding:0.25rem 0; border-bottom:1px solid #f8fafc; color:#334155;">
                                <span>Rice Cooker</span><strong style="color:#0f172a;">${this.escapeHtml(riceFee)}</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between; padding:0.25rem 0; border-bottom:1px solid #f8fafc; color:#334155;">
                                <span>Electric Kettle</span><strong style="color:#0f172a;">${this.escapeHtml(kettleFee)}</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between; padding:0.25rem 0; border-bottom:1px solid #f8fafc; color:#334155;">
                                <span>Electric Fan</span><strong style="color:#0f172a;">${this.escapeHtml(fanFee)}</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between; padding:0.25rem 0; color:#334155;">
                                <span>Electric Stove</span><strong style="color:#0f172a;">₱250 – ₱400</strong>
                            </div>
                        </div>
                        <div>
                            <div style="font-weight:700; color:#0284c7; margin-bottom:0.3rem; font-size:0.8rem;">Beverage Corkages</div>
                            <div style="display:flex; justify-content:space-between; padding:0.25rem 0; border-bottom:1px solid #f8fafc; color:#334155;">
                                <span>Beer (Small Bottle)</span><strong style="color:#0f172a;">₱20 / bottle</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between; padding:0.25rem 0; border-bottom:1px solid #f8fafc; color:#334155;">
                                <span>Beer (Big Bottle / Liter)</span><strong style="color:#0f172a;">₱50 / bottle</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between; padding:0.25rem 0; border-bottom:1px solid #f8fafc; color:#334155;">
                                <span>Wine Bottle</span><strong style="color:#0f172a;">₱100 / bottle</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between; padding:0.3rem 0.5rem; margin-top:0.2rem; background:#fff1f2; border:1px solid #fecdd3; border-radius:6px; color:#be123c; font-weight:700;">
                                <span>Hard Liquor / Spirits</span><span>Strictly Prohibited</span>
                            </div>
                        </div>
                    </div>
                </div>`;
                })()}

                <!-- Terms & Conditions Agreement -->
                <div style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:12px; padding:0.8rem 1rem; margin-top:0.65rem; transition:all 0.25s;" id="bookingTermsBox">
                    <div style="display:flex; align-items:flex-start; gap:0.65rem; font-size:0.82rem; color:#1e293b; line-height:1.4;">
                        <input type="checkbox" id="bookingTermsAgree" onchange="CustomerApp.onTermsCheckChange(this)" style="width:18px; height:18px; margin-top:1px; accent-color:#0284c7; cursor:pointer; flex-shrink:0;">
                        <div style="user-select:none;">
                            <label for="bookingTermsAgree" style="cursor:pointer; display:inline; color:#1e293b; font-weight:500;">
                                I have read and agree to the 
                            </label>
                            <a href="javascript:void(0)" role="button" onclick="CustomerApp.openTermsModal(event); return false;" style="color:#0284c7; font-weight:700; text-decoration:underline; cursor:pointer;">Terms &amp; Conditions and Resort Policies</a>.
                        </div>
                    </div>
                </div>
            `;
            footer.innerHTML = `
                <button class="btn btn-secondary" onclick="CustomerApp.setStep(3)">← Back to Guest Info</button>
                <button class="btn btn-primary" id="btnSubmitBooking" style="background:linear-gradient(135deg, #0057e7, #0041b3);" onclick="CustomerApp.submitReservation()">
                    ${isPlanFull
                    ? `Proceed to GCash QR Payment (₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}) →`
                    : `Proceed to GCash 50% Downpayment (₱${downpaymentAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}) →`}
                </button>
            `;
        }
    },

    selectPaymentPlan(plan) {
        this.selectedPaymentPlan = plan;
        const cardDown = document.getElementById('planCardDownpayment');
        const cardFull = document.getElementById('planCardFull');
        const radioDown = document.getElementById('radioPlanDownpayment');
        const radioFull = document.getElementById('radioPlanFull');
        const submitBtn = document.getElementById('btnSubmitBooking');
        const totals = this.calculateTotals();
        const downpaymentAmt = Math.round(totals.total * 0.5 * 100) / 100;

        if (plan === 'full') {
            if (radioFull) radioFull.checked = true;
            if (cardFull) {
                cardFull.style.borderColor = '#16a34a';
                cardFull.style.background = '#f0fdf4';
            }
            if (cardDown) {
                cardDown.style.borderColor = '#e2e8f0';
                cardDown.style.background = '#f8fafc';
            }
            if (submitBtn) {
                submitBtn.innerText = `Proceed to GCash QR Payment (₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}) →`;
            }
        } else {
            if (radioDown) radioDown.checked = true;
            if (cardDown) {
                cardDown.style.borderColor = '#6366f1';
                cardDown.style.background = '#f5f3ff';
            }
            if (cardFull) {
                cardFull.style.borderColor = '#e2e8f0';
                cardFull.style.background = '#f8fafc';
            }
            if (submitBtn) {
                submitBtn.innerText = `Proceed to GCash 50% Downpayment (₱${downpaymentAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}) →`;
            }
        }
    },

    updateTicketQty(delta) {
        this.updateCount('adult_qty', delta);
    },

    updateQty(field, delta) {
        this.updateCount(field, delta);
    },

    validateStep3AndProceed() {
        if (!this.isCustomerAuthenticated()) {
            this.closeBookingModal();
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }

        const nameEl = document.getElementById('step3Name');
        const phoneEl = document.getElementById('step3Phone');
        const emailEl = document.getElementById('step3Email');
        const notesEl = document.getElementById('step3Notes');

        const name = nameEl ? nameEl.value.trim() : (this.bookingData.guest_name || '').trim();
        const phone = phoneEl ? phoneEl.value.trim() : (this.bookingData.contact_number || '').trim();
        const email = emailEl ? emailEl.value.trim() : (this.bookingData.email || '').trim();
        const notes = notesEl ? notesEl.value.trim() : (this.bookingData.notes || '').trim();

        if (!name || !phone) {
            alert("Please enter your Lead Guest Name and Contact Mobile Number.");
            return;
        }

        const cleanPhone = phone.replace(/[\s\-()]/g, '');
        if (cleanPhone.length < 10) {
            alert("Please enter a valid Philippine mobile number (11 digits, e.g. 09171234567).");
            return;
        }

        this.bookingData.guest_name = name;
        this.bookingData.contact_number = cleanPhone;
        this.bookingData.email = email;
        this.bookingData.notes = notes;

        this.setStep(4);
    },

    async submitReservation() {
        if (!this.isCustomerAuthenticated()) {
            alert("Account required: You must have an account to complete your booking. Redirecting to login...");
            this.closeBookingModal();
            if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
            return;
        }

        const totals = this.calculateTotals();
        if (totals.total <= 0) {
            alert("Please select at least 1 ticket, cottage, or room pass before proceeding.");
            this.setStep(2);
            return;
        }

        const capCheck = this.checkCapacityLimits();
        if (!capCheck.valid) {
            alert(capCheck.error);
            this.setStep(2);
            return;
        }

        const guestName = (this.bookingData.guest_name || '').trim();
        const contactNum = (this.bookingData.contact_number || '').trim();
        if (!guestName || !contactNum) {
            alert("Please provide your Lead Guest Name and Contact Mobile Number.");
            this.setStep(3);
            return;
        }

        // Mandatory Terms & Conditions Agreement Verification
        const termsAgree = document.getElementById('bookingTermsAgree');
        if (termsAgree && !termsAgree.checked) {
            const box = document.getElementById('bookingTermsBox');
            if (box) {
                box.style.borderColor = '#ef4444';
                box.style.background = '#fef2f2';
                box.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            alert("Please read and accept the Terms & Conditions and Resort Policies before confirming your payment.");
            return;
        }

        this.openGCashPaymentModal();
    },

    gcashCountdownTimer: null,
    gcashRemainingSeconds: 7200,
    selectedReceiptFile: null,

    openGCashPaymentModal() {
        const totals = this.calculateTotals();
        const plan = this.selectedPaymentPlan || 'downpayment';
        const isPlanFull = (plan === 'full');
        const downpaymentAmt = Math.round(totals.total * 0.5 * 100) / 100;
        const balanceAmt = isPlanFull ? 0 : Math.round((totals.total - downpaymentAmt) * 100) / 100;
        const chargeAmt = isPlanFull ? totals.total : downpaymentAmt;
        this.selectedReceiptFile = null;

        let modal = document.getElementById('gcashPaymentOverlayModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'gcashPaymentOverlayModal';
            modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.75); backdrop-filter:blur(6px); z-index:100050; display:flex; align-items:center; justify-content:center; padding:1rem; overflow-y:auto;';
            document.body.appendChild(modal);
        }

        const summaryRowsHtml = (totals.lineItems && totals.lineItems.length > 0)
            ? totals.lineItems.map(li => `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.55rem; font-size:0.9rem; color:#e0f2fe;">
                    <span>${this.escapeHtml(li.label)}</span>
                    <strong style="color:#ffffff;">${this.escapeHtml(li.amount)}</strong>
                </div>
            `).join('')
            : `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.55rem; font-size:0.9rem; color:#e0f2fe;">
                    <span>${this.escapeHtml(this.bookingData.amenity_type)}</span>
                    <strong style="color:#ffffff;">₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                </div>
            `;

        const hasSecDep = (totals.lineItems || []).some(li => (li.label || '').toLowerCase().includes('security deposit'));
        const secDepRow = !hasSecDep ? `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.55rem; font-size:0.9rem; color:#e0f2fe;">
                <span>Security Deposit</span>
                <strong style="color:#ffffff;">₱0.00</strong>
            </div>
        ` : '';

        modal.innerHTML = `
            <style>
                @media (max-width: 780px) {
                    .gcash-modal-grid { grid-template-columns: 1fr !important; }
                }
            </style>
            <div class="gcash-modal-grid" style="background:#ffffff; border-radius:22px; width:100%; max-width:900px; overflow:hidden; display:grid; grid-template-columns:360px 1fr; box-shadow:0 25px 60px -15px rgba(0,0,0,0.45); font-family:'Plus Jakarta Sans',sans-serif; margin:auto;">
                <!-- Left Blue Summary Column -->
                <div style="background:linear-gradient(165deg, #0057e7 0%, #0041b3 100%); background-image:radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(165deg, #0057e7 0%, #0041b3 100%); background-size:18px 18px, 100% 100%; color:#ffffff; padding:2rem 1.75rem; display:flex; flex-direction:column; justify-content:space-between;">
                    <div>
                        <!-- Top Badges -->
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.65rem; gap:0.5rem;">
                            <div style="display:flex; align-items:center; gap:0.55rem;">
                                <span style="background:#ffffff; color:#0057e7; font-weight:800; font-size:0.85rem; padding:0.3rem 0.7rem; border-radius:8px; letter-spacing:0.01em;">GCash</span>
                                <span style="font-size:0.82rem; font-weight:600; color:#dbeafe;">Official Partner</span>
                            </div>
                            <div style="background:rgba(15,23,42,0.35); border:1px solid rgba(255,255,255,0.2); padding:0.28rem 0.75rem; border-radius:20px; display:inline-flex; align-items:center; gap:0.35rem; font-size:0.8rem; font-weight:700; font-family:monospace;">
                                <span style="color:#f87171;">🕒</span>
                                <span id="gcashModalTimerDisplay">02:00:00</span>
                            </div>
                        </div>

                        <h3 style="margin:0 0 0.4rem 0; font-size:1.5rem; font-weight:800; color:#ffffff; font-family:'Outfit',sans-serif;">
                            ${isPlanFull ? 'Full Payment Required' : 'Down Payment Required'}
                        </h3>
                        <p style="margin:0 0 1.35rem 0; font-size:0.84rem; color:#dbeafe; line-height:1.45;">
                            Complete your payment within 2 hours to hold your ${this.bookingData.category === 'room' ? 'room' : 'resort'} reservation.
                        </p>

                        <!-- Reservation Summary Card -->
                        <div style="background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); border-radius:16px; padding:1.15rem 1.2rem; margin-bottom:1.15rem;">
                            <div style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#bfdbfe; margin-bottom:0.75rem;">
                                RESERVATION SUMMARY
                            </div>
                            ${summaryRowsHtml}
                            ${secDepRow}
                            <div style="border-top:1px solid rgba(255,255,255,0.2); margin:0.7rem 0; padding-top:0.7rem; display:flex; justify-content:space-between; align-items:center; font-size:0.95rem;">
                                <span style="color:#eff6ff; font-weight:600;">Total Booking Value</span>
                                <strong style="font-size:1.05rem; color:#ffffff;">₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                            </div>

                            <div style="background:rgba(15,23,42,0.25); border:1px solid rgba(255,255,255,0.22); border-radius:12px; padding:0.85rem 0.95rem; margin-top:0.65rem;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.35rem;">
                                    <span style="font-size:0.8rem; font-weight:800; color:#fde047;">
                                        ${isPlanFull ? 'Full Payment (100%)' : 'Required Down Payment (50%)'}
                                    </span>
                                    <strong style="font-size:1.3rem; font-weight:800; color:#fde047; font-family:'Outfit',sans-serif;">
                                        ₱${chargeAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                    </strong>
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.78rem; color:#bfdbfe;">
                                    <span>Balance Due at Check-In:</span>
                                    <strong>₱${balanceAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                                </div>
                            </div>
                        </div>

                        <!-- Merchant Information Card -->
                        <div style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.18); border-radius:14px; padding:0.95rem 1.15rem; font-size:0.8rem;">
                            <div style="font-weight:700; color:#dbeafe; margin-bottom:0.45rem;">Merchant Information</div>
                            <div style="display:flex; justify-content:space-between; margin-bottom:0.3rem;">
                                <span style="color:#bfdbfe;">Account Name:</span>
                                <strong style="color:#ffffff;">MA*C RI****D F.</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between; margin-bottom:0.3rem;">
                                <span style="color:#bfdbfe;">Resort Name:</span>
                                <strong style="color:#ffffff;">COCO VALLEY WATERPARK</strong>
                            </div>
                            <div style="display:flex; justify-content:space-between;">
                                <span style="color:#bfdbfe;">Policy:</span>
                                <strong style="color:#fde047;">Strictly Non-Refundable</strong>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top:1.5rem; font-size:0.78rem; color:#bfdbfe; display:flex; align-items:center; gap:0.45rem;">
                        <span>🛡️</span>
                        <span>SSL Encrypted Payment</span>
                    </div>
                </div>

                <!-- Right White Verification Column -->
                <div style="padding:2rem 2.15rem; background:#ffffff; color:#0f172a; display:flex; flex-direction:column; justify-content:space-between;">
                    <div>
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.15rem;">
                            <h3 style="margin:0; font-size:1.35rem; font-weight:800; color:#0f172a; font-family:'Outfit',sans-serif;">Scan &amp; Verify GCash Payment</h3>
                            <button type="button" onclick="CustomerApp.closeGCashPaymentModal()" style="background:none; border:none; font-size:1.6rem; line-height:1; color:#64748b; cursor:pointer; padding:0.2rem 0.4rem;">&times;</button>
                        </div>

                        <!-- 3 Step Pills -->
                        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:0.65rem; margin-bottom:1.15rem;">
                            <div style="border:1px solid #e2e8f0; border-radius:12px; padding:0.65rem 0.5rem; text-align:center; background:#f8fafc;">
                                <div style="width:22px; height:22px; border-radius:50%; background:#dbeafe; color:#0057e7; font-size:0.75rem; font-weight:800; display:flex; align-items:center; justify-content:center; margin:0 auto 0.3rem;">1</div>
                                <div style="font-size:0.74rem; font-weight:700; color:#334155;">Scan QR or Send to No.</div>
                            </div>
                            <div style="border:1px solid #e2e8f0; border-radius:12px; padding:0.65rem 0.5rem; text-align:center; background:#f8fafc;">
                                <div style="width:22px; height:22px; border-radius:50%; background:#dbeafe; color:#0057e7; font-size:0.75rem; font-weight:800; display:flex; align-items:center; justify-content:center; margin:0 auto 0.3rem;">2</div>
                                <div style="font-size:0.74rem; font-weight:700; color:#334155;">Pay exact ₱${chargeAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                            </div>
                            <div style="border:1px solid #e2e8f0; border-radius:12px; padding:0.65rem 0.5rem; text-align:center; background:#f8fafc;">
                                <div style="width:22px; height:22px; border-radius:50%; background:#dbeafe; color:#0057e7; font-size:0.75rem; font-weight:800; display:flex; align-items:center; justify-content:center; margin:0 auto 0.3rem;">3</div>
                                <div style="font-size:0.74rem; font-weight:700; color:#334155;">Enter Ref # below</div>
                            </div>
                        </div>

                        <!-- QR Code Display Box -->
                        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:16px; padding:1.15rem; margin-bottom:1.15rem; display:flex; align-items:center; gap:1.25rem; flex-wrap:wrap;">
                            <div style="background:#ffffff; padding:0.65rem; border-radius:14px; box-shadow:0 4px 14px rgba(15,23,42,0.08); border:1px solid #e2e8f0; text-align:center; flex-shrink:0; margin:0 auto;">
                                <img src="assets/images/gcash_qr.png?v=${Date.now()}" alt="Official GCash / InstaPay QR Code" style="width:155px; height:175px; object-fit:contain; display:block;">
                            </div>
                            <div style="flex:1; min-width:200px;">
                                <span style="display:inline-block; background:#e0f2fe; color:#0369a1; font-size:0.72rem; font-weight:800; padding:0.22rem 0.65rem; border-radius:8px; margin-bottom:0.5rem;">
                                    Official QR Ph / GCash Code
                                </span>
                                <p style="margin:0 0 0.5rem 0; font-size:0.83rem; color:#475569; line-height:1.5;">
                                    Open your GCash app, tap <strong>"QR"</strong> on the bottom bar, and scan this code to complete the transfer directly.
                                </p>
                                <div style="font-size:0.78rem; font-weight:800; color:#0057e7;">
                                    Account: MA*C RI****D F.
                                </div>
                            </div>
                        </div>

                        <!-- 13-Digit Reference Number Input -->
                        <div style="margin-bottom:1rem;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
                                <label for="gcashModalRefInput" style="font-size:0.78rem; font-weight:800; color:#1e293b; text-transform:uppercase; letter-spacing:0.03em;">
                                    GCASH 13-DIGIT REFERENCE NO. <span style="color:#ef4444;">*</span>
                                </label>
                                <span id="gcashRefDigitCounter" style="font-size:0.76rem; color:#64748b; font-weight:700;">0/13 digits</span>
                            </div>
                            <div style="position:relative;">
                                <input type="text" id="gcashModalRefInput" data-type="reference" data-no-format="1" inputmode="numeric" maxlength="16" placeholder="e.g. 1000 1234 5678 9" oninput="CustomerApp.onGCashRefInput(this)" style="width:100%; padding:0.85rem 2.5rem 0.85rem 1rem; font-size:1.08rem; font-weight:700; font-family:monospace; letter-spacing:0.06em; border:1.5px solid #cbd5e1; border-radius:12px; color:#0f172a; background:#ffffff; outline:none; box-sizing:border-box;">
                                <span style="position:absolute; right:12px; top:50%; transform:translateY(-50%); width:20px; height:20px; border-radius:50%; background:#cbd5e1; color:#ffffff; font-size:0.72rem; font-weight:800; display:flex; align-items:center; justify-content:center;" title="Enter the 13-digit Ref No. from your GCash SMS or app receipt">?</span>
                            </div>
                            <div style="font-size:0.74rem; color:#64748b; margin-top:0.3rem;">
                                Found on your GCash transaction confirmation receipt SMS or inbox message.
                            </div>
                        </div>

                        <!-- Upload Receipt Screenshot -->
                        <div style="margin-bottom:1rem;">
                            <label style="display:block; font-size:0.76rem; font-weight:800; color:#1e293b; text-transform:uppercase; letter-spacing:0.03em; margin-bottom:0.35rem;">
                                UPLOAD RECEIPT SCREENSHOT <span style="color:#ef4444;">*</span> <span style="color:#0284c7; font-weight:700;">(REQUIRED FOR FASTER APPROVAL)</span>
                            </label>
                            <input type="file" id="gcashModalReceiptInput" accept="image/*" required style="display:none;" onchange="CustomerApp.onGCashReceiptSelected(this)">
                            <div id="gcashReceiptDropzone" onclick="document.getElementById('gcashModalReceiptInput').click()" style="border:1.5px dashed #cbd5e1; border-radius:12px; padding:0.85rem 1rem; text-align:center; cursor:pointer; background:#f8fafc; transition:all 0.2s ease; display:flex; align-items:center; justify-content:center; gap:0.5rem; font-size:0.84rem; color:#475569; font-weight:600;">
                                <span style="color:#0057e7; font-size:1.1rem;">☁️</span>
                                <span id="gcashReceiptLabel">Click to attach GCash receipt screenshot (Required)</span>
                            </div>
                        </div>

                        <!-- Non-Refundable Warning Box -->
                        <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:12px; padding:0.75rem 0.95rem; margin-bottom:1.15rem; display:flex; align-items:flex-start; gap:0.6rem; font-size:0.79rem; color:#92400e; line-height:1.45;">
                            <span style="font-size:1rem;">⚠️</span>
                            <div>
                                ${isPlanFull ? 'Full payments' : 'Down payments'} are <strong>strictly non-refundable</strong> once verified. Please ensure the reference number is entered accurately.
                            </div>
                        </div>
                    </div>

                    <button type="button" id="btnConfirmGCashSubmit" onclick="CustomerApp.confirmGCashReservationSubmit()" style="width:100%; padding:0.95rem 1.25rem; border-radius:12px; border:none; background:#cbd5e1; color:#475569; font-size:0.95rem; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:0.5rem; transition:all 0.2s ease;">
                        <span>✓</span>
                        <span>Submit Payment for Verification</span>
                    </button>
                </div>
            </div>
        `;

        modal.style.display = 'flex';
        this.startGCashCountdown(7200);
        setTimeout(() => {
            const inp = document.getElementById('gcashModalRefInput');
            if (inp) inp.focus();
        }, 100);
    },

    startGCashCountdown(seconds) {
        if (this.gcashCountdownTimer) clearInterval(this.gcashCountdownTimer);
        this.gcashRemainingSeconds = seconds;
        const updateTimer = () => {
            const el = document.getElementById('gcashModalTimerDisplay');
            if (!el) {
                clearInterval(this.gcashCountdownTimer);
                return;
            }
            const hrs = Math.floor(this.gcashRemainingSeconds / 3600);
            const mins = Math.floor((this.gcashRemainingSeconds % 3600) / 60);
            const secs = this.gcashRemainingSeconds % 60;
            el.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
            if (this.gcashRemainingSeconds > 0) {
                this.gcashRemainingSeconds--;
            }
        };
        updateTimer();
        this.gcashCountdownTimer = setInterval(updateTimer, 1000);
    },

    closeGCashPaymentModal() {
        if (this.gcashCountdownTimer) clearInterval(this.gcashCountdownTimer);
        const modal = document.getElementById('gcashPaymentOverlayModal');
        if (modal) {
            modal.style.display = 'none';
        }
    },

    updateGCashSubmitBtnState() {
        const refInput = document.getElementById('gcashModalRefInput');
        const digits = (refInput && refInput.value ? refInput.value : '').replace(/\D/g, '').slice(0, 13);
        const hasReceipt = !!this.selectedReceiptFile;
        const btn = document.getElementById('btnConfirmGCashSubmit');
        if (btn) {
            if (digits.length === 13 && hasReceipt) {
                btn.style.background = 'linear-gradient(135deg, #0057e7, #0041b3)';
                btn.style.color = '#ffffff';
                btn.style.boxShadow = '0 8px 20px rgba(0, 87, 231, 0.3)';
            } else {
                btn.style.background = '#cbd5e1';
                btn.style.color = '#475569';
                btn.style.boxShadow = 'none';
            }
        }
    },

    onGCashRefInput(inputEl) {
        const digits = (inputEl.value || '').replace(/\D/g, '').slice(0, 13);
        // Format as 4-4-4-1 (e.g. 1000 1234 5678 9)
        let formatted = '';
        for (let i = 0; i < digits.length; i++) {
            if (i > 0 && i % 4 === 0) formatted += ' ';
            formatted += digits[i];
        }
        inputEl.value = formatted;

        const counter = document.getElementById('gcashRefDigitCounter');
        if (counter) {
            counter.textContent = `${digits.length}/13 digits`;
            counter.style.color = (digits.length === 13) ? '#16a34a' : '#64748b';
        }

        inputEl.style.borderColor = (digits.length === 13) ? '#16a34a' : '#cbd5e1';
        this.updateGCashSubmitBtnState();
    },

    onGCashReceiptSelected(fileInput) {
        const file = fileInput.files && fileInput.files[0];
        const label = document.getElementById('gcashReceiptLabel');
        const dropzone = document.getElementById('gcashReceiptDropzone');
        if (file) {
            this.selectedReceiptFile = file;
            if (label) label.textContent = `✓ Attached: ${file.name}`;
            if (dropzone) {
                dropzone.style.borderColor = '#16a34a';
                dropzone.style.background = '#f0fdf4';
                dropzone.style.color = '#15803d';
            }
        } else {
            this.selectedReceiptFile = null;
            if (label) label.textContent = 'Click to attach GCash receipt screenshot (Required)';
            if (dropzone) {
                dropzone.style.borderColor = '#cbd5e1';
                dropzone.style.background = '#f8fafc';
                dropzone.style.color = '#475569';
            }
        }
        this.updateGCashSubmitBtnState();
    },

    async confirmGCashReservationSubmit() {
        const refInput = document.getElementById('gcashModalRefInput');
        const rawDigits = refInput ? refInput.value.replace(/\D/g, '') : '';
        if (rawDigits.length !== 13) {
            if (refInput) {
                refInput.style.borderColor = '#ef4444';
                refInput.focus();
            }
            alert("Please enter a valid 13-digit GCash Reference Number from your receipt.");
            return;
        }

        if (!this.selectedReceiptFile) {
            const dropzone = document.getElementById('gcashReceiptDropzone');
            if (dropzone) {
                dropzone.style.borderColor = '#ef4444';
                dropzone.style.background = '#fef2f2';
                dropzone.style.color = '#dc2626';
            }
            alert("Please upload your GCash receipt screenshot (required for faster approval).");
            return;
        }

        const totals = this.calculateTotals();
        const plan = this.selectedPaymentPlan || 'downpayment';
        const downpaymentAmt = Math.round(totals.total * 0.5 * 100) / 100;
        const balanceAmt = (plan === 'full') ? 0 : Math.round((totals.total - downpaymentAmt) * 100) / 100;

        const btn = document.getElementById('btnConfirmGCashSubmit');
        const origHtml = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span>⏳ Verifying GCash Reference &amp; Confirming Booking...</span>';
        }

        const formData = new FormData();
        formData.append('guest_name', (this.bookingData.guest_name || '').trim());
        formData.append('contact_number', (this.bookingData.contact_number || '').trim());
        formData.append('terms_agreed', '1');
        formData.append('email', (this.bookingData.email || '').trim());
        formData.append('arrival_date', this.bookingData.arrival_date);
        formData.append('visit_time', this.bookingData.visit_time);
        formData.append('guest_count', totals.guestCount);
        formData.append('amenity_type', this.bookingData.amenity_type);
        formData.append('total_amount', totals.total);
        formData.append('payment_plan', plan);
        formData.append('downpayment_amount', plan === 'full' ? totals.total : downpaymentAmt);
        formData.append('balance_amount', balanceAmt);
        formData.append('payment_method', 'GCash');
        formData.append('gcash_reference_no', rawDigits);
        formData.append('notes', `[${plan === 'full' ? 'Full GCash Online' : '50% GCash Downpayment (Bal: ₱' + balanceAmt.toFixed(2) + ' at counter)'}] ${this.bookingData.notes || ''} | Details: ${totals.itemsBreakdown.join('; ')}`);
        formData.append('source', 'Online Customer Portal');

        if (this.selectedReceiptFile) {
            formData.append('payment_proof', this.selectedReceiptFile);
        }

        if (this.currentCustomer && this.currentCustomer.id) {
            formData.append('customer_id', this.currentCustomer.id);
        }

        try {
            const res = await fetch('api.php?action=create_reservation', {
                method: 'POST',
                body: formData
            });
            const json = await res.json();
            if (json.success && json.data) {
                this.closeGCashPaymentModal();
                this.showConfirmationModal(json.data);
            } else {
                alert(json.message || "Failed to verify GCash payment. Please check your reference number.");
            }
        } catch (e) {
            console.error("GCash booking error:", e);
            alert(e.message || "Network error submitting GCash payment. Please try again.");
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origHtml;
            }
        }
    },

    showConfirmationModal(data) {
        this.closeBookingModal();

        const body = document.getElementById('confirmationModalBody');
        const bookingRef = data.booking_id || ('CVR-RES-' + Math.floor(Math.random() * 90000 + 10000));
        const totals = this.calculateTotals();

        const isFullPaid = (data.payment_status === 'Paid' || this.selectedPaymentPlan === 'full');
        const downpaymentAmt = isFullPaid ? totals.total : Math.round(totals.total * 0.5 * 100) / 100;
        const balanceAmt = isFullPaid ? 0 : Math.round((totals.total - downpaymentAmt) * 100) / 100;
        const gcashRef = data.payment_reference || '';

        const qrCode = data.qr_code || data.qr_token || bookingRef;
        this.lastConfirmedBooking = {
            booking_id: bookingRef,
            qr_code: qrCode,
            guest_name: this.bookingData.guest_name,
            arrival_date: this.bookingData.arrival_date,
            visit_time: this.bookingData.visit_time,
            amenity_type: this.bookingData.amenity_type,
            guest_count: totals.guestCount,
            total_amount: totals.total,
            downpayment_amount: downpaymentAmt,
            balance_amount: balanceAmt,
            status: data.status || 'Confirmed',
            payment_status: data.payment_status || (isFullPaid ? 'Paid' : 'Deposit Paid'),
            payment_method: 'GCash',
            payment_reference: gcashRef
        };

        const qrBadge = (window.CocoBarcode && typeof CocoBarcode.renderQRBadgeHTML === 'function')
            ? CocoBarcode.renderQRBadgeHTML(qrCode, {
                title: 'OFFICIAL BOOKING QR CODE',
                subtitle: 'Present this QR code at front desk counter for staff verification',
                display: bookingRef
            })
            : `
                <div class="barcode-box">
                    <div style="font-family:monospace; font-weight:800; font-size:1.4rem; letter-spacing:4px; color:#0f172a;">${bookingRef}</div>
                    <div style="font-size:0.75rem; margin-top:0.3rem; color:var(--text-muted);">Present code at front desk counter</div>
                </div>
            `;

        body.innerHTML = `
            <div style="text-align:center; padding:1rem 0;">
                <div style="width:70px; height:70px; background:#dcfce7; color:#166534; font-size:2.5rem; border-radius:50%; display:flex; align-items:center; justify-content:center; margin:0 auto 1.25rem auto;">
                    ✓
                </div>
                <h3 style="font-size:1.6rem; color:var(--dark-bg); margin-bottom:0.5rem;">GCash Payment Submitted!</h3>
                <p style="color:var(--text-muted); font-size:0.95rem;">Your reservation is now <strong>Pending Verification</strong> by Admin/Staff (Ref #<strong>${this.escapeHtml(gcashRef)}</strong>).</p>
                
                <!-- Downpayment Notice Card -->
                <div style="background:#eff6ff; border:1.5px solid #bfdbfe; border-radius:12px; padding:1rem 1.25rem; margin:1rem 0; text-align:left;">
                    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.4rem;">
                        <strong style="color:#1e40af; font-size:0.95rem;">⏳ Pending Admin / Staff Verification</strong>
                        <span style="background:#dbeafe; color:#0057e7; font-size:0.72rem; font-weight:800; padding:0.2rem 0.55rem; border-radius:20px; border:1px solid #93c5fd;">REF #${this.escapeHtml(gcashRef)}</span>
                    </div>
                    <p style="margin:0 0 0.5rem 0; font-size:0.85rem; color:#1e3a8a; line-height:1.5;">
                        ${isFullPaid
                            ? `Your full payment of <strong>₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong> and receipt screenshot have been submitted for Admin/Staff verification.`
                            : `Your 50% downpayment (<strong>₱${downpaymentAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>) and receipt screenshot have been submitted. Remaining balance (<strong>₱${balanceAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>) will be verified by Admin/Staff upon settlement.`}
                    </p>
                </div>

                <div class="digital-ticket-card">
                    <div style="font-size:0.8rem; font-weight:700; text-transform:uppercase; color:var(--primary); letter-spacing:0.05em;">Booking Reference Code</div>
                    <div style="font-size:1.8rem; font-family:var(--font-heading); font-weight:800; color:var(--dark-bg); margin:0.3rem 0;">${bookingRef}</div>
                    
                    <div style="font-size:0.9rem; color:var(--text-main); margin-top:0.75rem; text-align:left; background:#fff; padding:1rem; border-radius:10px; border:1px solid #e2e8f0;">
                        <div style="margin-bottom:0.35rem;"><strong>Lead Guest:</strong> ${this.escapeHtml(this.bookingData.guest_name)}</div>
                        <div style="margin-bottom:0.35rem;"><strong>Date of Visit:</strong> ${this.bookingData.arrival_date} (${this.bookingData.visit_time})</div>
                        <div style="margin-bottom:0.35rem;"><strong>Package:</strong> ${this.escapeHtml(this.bookingData.amenity_type)}</div>
                        <div style="margin-bottom:0.35rem;"><strong>Guests:</strong> ${totals.guestCount} Person(s)</div>
                        <div style="margin-bottom:0.35rem;"><strong>Total Package:</strong> ₱${totals.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                        <div style="margin-bottom:0.35rem;"><strong>GCash Paid (${isFullPaid ? '100%' : '50%'}):</strong> <span style="color:#0057e7; font-weight:700;">₱${downpaymentAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })} (Ref #${this.escapeHtml(gcashRef)})</span></div>
                        <div style="margin-bottom:0.35rem;"><strong>Balance Due upon Arrival:</strong> <span style="color:#b45309; font-weight:700;">₱${balanceAmt.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div>
                        <div style="margin-bottom:0.35rem;"><strong>Booking Status:</strong> <span style="background:#fef9c3; color:#854d0e; font-weight:700; padding:2px 8px; border-radius:6px; font-size:0.8rem;">⏳ Pending (${this.escapeHtml(data.payment_status || 'Deposit Paid')})</span></div>
                    </div>

                    <div style="margin-top:1rem;">
                        ${qrBadge}
                    </div>
                </div>

                <div style="margin-top:1.5rem; display:flex; gap:1rem; justify-content:center; flex-wrap:wrap;">
                    <button class="btn btn-primary" onclick="CustomerApp.downloadConfirmedPass()" style="display:inline-flex; align-items:center; gap:0.45rem;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        <span>Download Digital Pass / E-Voucher</span>
                    </button>
                    <a href="customer/bookings.php" class="btn btn-secondary" style="text-decoration:none;">View in My Bookings →</a>
                </div>
            </div>
        `;

        document.getElementById('confirmationModal').classList.add('active');
    },

    downloadConfirmedPass() {
        if (window.CocoBarcode && typeof CocoBarcode.downloadVoucher === 'function' && this.lastConfirmedBooking) {
            CocoBarcode.downloadVoucher(this.lastConfirmedBooking);
        }
    },

    printConfirmedPass() {
        this.downloadConfirmedPass();
    },

    onTermsCheckChange(chk) {
        const box = document.getElementById('bookingTermsBox');
        if (box) {
            if (chk && chk.checked) {
                box.style.borderColor = '#10b981';
                box.style.background = '#f0fdf4';
            } else {
                box.style.borderColor = '#cbd5e1';
                box.style.background = '#f8fafc';
            }
        }
    },

    openTermsModal(e, sectionId = null) {
        if (e) {
            if (typeof e.preventDefault === 'function') e.preventDefault();
            if (typeof e.stopPropagation === 'function') e.stopPropagation();
        }
        const m = document.getElementById('termsModal');
        if (m) {
            m.classList.add('active');
            m.style.display = 'flex';
            m.style.opacity = '1';
            m.style.visibility = 'visible';
            m.style.pointerEvents = 'auto';

            if (sectionId) {
                setTimeout(() => {
                    const sec = document.getElementById(sectionId);
                    if (sec) {
                        sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        const origBg = sec.style.backgroundColor;
                        sec.style.transition = 'background-color 0.4s ease';
                        sec.style.backgroundColor = 'rgba(2, 132, 199, 0.15)';
                        sec.style.borderRadius = '8px';
                        sec.style.padding = '0.5rem';
                        setTimeout(() => {
                            sec.style.backgroundColor = origBg || '';
                        }, 1400);
                    }
                }, 80);
            } else {
                const modalBody = m.querySelector('.modal-body');
                if (modalBody) modalBody.scrollTop = 0;
            }
        }
    },

    closeTermsModal() {
        const m = document.getElementById('termsModal');
        if (m) {
            m.classList.remove('active');
            m.style.display = 'none';
            m.style.opacity = '';
            m.style.visibility = '';
            m.style.pointerEvents = '';
        }
    },

    acceptTermsFromModal() {
        const chk = document.getElementById('bookingTermsAgree');
        if (chk) {
            chk.checked = true;
            this.onTermsCheckChange(chk);
        }
        this.closeTermsModal();
    },

    redirectToLogin(target = 'customer.php?action=book') {
        if (window.showCocoValleyDemoNotice) { window.showCocoValleyDemoNotice('Online Booking & Customer Login'); }
    },

    async openPortalModal() {
        if (!this.currentCustomer) return;

        const modal = document.getElementById('portalModal');
        const body = document.getElementById('portalModalBody');
        body.innerHTML = '<div style="text-align:center; padding:2rem;">Loading your account bookings & digital passes...</div>';
        modal.classList.add('active');

        try {
            const res = await fetch('api.php?action=get_customer_portal_data');
            const json = await res.json();

            if (json.success && json.data) {
                const resList = json.data.reservations || [];
                const ticketsList = json.data.digital_tickets || [];
                const isNewAccount = (resList.length === 0);
                const greetingTitle = isNewAccount
                    ? `Welcome, ${this.escapeHtml(this.currentCustomer.full_name)}`
                    : `Welcome back, ${this.escapeHtml(this.currentCustomer.full_name)}`;

                body.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem; border-bottom:1px solid #e2e8f0; padding-bottom:1rem;">
                        <div>
                            <h3 style="margin:0;">${greetingTitle}</h3>
                            <span style="font-size:0.85rem; color:var(--text-muted);">${this.escapeHtml(this.currentCustomer.email)} | ${this.escapeHtml(this.currentCustomer.phone || '')}</span>
                        </div>
                        <button class="btn btn-outline" style="font-size:0.8rem;" onclick="CustomerApp.handleLogout()">Log Out</button>
                    </div>

                    <h4 style="margin-bottom:1rem;">My Bookings &amp; Passes (${resList.length})</h4>
                    ${resList.length === 0 ? '<p style="color:var(--text-muted);">No booking reservations found.</p>' : resList.map(r => `
                        <div style="background:#f8fafc; border-radius:10px; padding:1rem; border:1px solid #e2e8f0; margin-bottom:1rem;">
                            <div style="display:flex; justify-content:space-between; font-weight:700;">
                                <span>Ref #${r.booking_id}</span>
                                <span class="badge ${r.status === 'Confirmed' ? 'badge-open' : 'badge-maint'}">${r.status}</span>
                            </div>
                            <div style="font-size:0.85rem; color:var(--text-muted); margin-top:0.3rem;">
                                Date: <strong>${r.arrival_date} (${r.visit_time})</strong> | Amenity: ${r.amenity_type} | Guests: ${r.guest_count}
                            </div>
                            <div style="margin-top:0.5rem; font-weight:600; color:var(--primary);">
                                Amount: ₱${parseFloat(r.total_amount).toFixed(2)} (${r.payment_status})
                            </div>
                        </div>
                    `).join('')}
                `;
            } else {
                body.innerHTML = `<p style="color:red;">Failed to fetch account records.</p>`;
            }
        } catch (err) {
            console.error("Portal error:", err);
            body.innerHTML = `<p style="color:red;">Error loading account info.</p>`;
        }
    },

    async handleLogout() {
        if (typeof confirmCustomerLogout === 'function') {
            confirmCustomerLogout(null, async () => {
                try {
                    await fetch('api.php?action=customer_logout');
                    this.currentCustomer = null;
                    this.updateCustomerUI();
                    const portalModal = document.getElementById('portalModal');
                    if (portalModal) portalModal.classList.remove('active');
                    window.location.href = 'customer/logout.php';
                } catch (e) {
                    console.error("Logout error:", e);
                    window.location.href = 'customer/logout.php';
                }
            });
            return;
        }

        if (!confirm("Are you sure you want to log out of your customer account?")) return;
        try {
            await fetch('api.php?action=customer_logout');
            this.currentCustomer = null;
            this.updateCustomerUI();
            const portalModal = document.getElementById('portalModal');
            if (portalModal) portalModal.classList.remove('active');
            window.location.href = 'customer/logout.php';
        } catch (e) {
            console.error("Logout error:", e);
            window.location.href = 'customer/logout.php';
        }
    },

    initParkMap() {
        const container = document.getElementById('parkMap');
        if (!container) return;

        if (typeof L !== 'undefined') {
            try {
                // Paliparan 3, Molino-Paliparan Road, Dasmariñas, Cavite
                const lat = 14.3175, lng = 120.9850;
                container.innerHTML = '';

                const map = L.map('parkMap', {
                    center: [lat, lng],
                    zoom: 15,
                    scrollWheelZoom: false
                });

                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 19,
                    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                }).addTo(map);

                const marker = L.marker([lat, lng]).addTo(map);
                marker.bindPopup(`
                    <div style="font-family:sans-serif; text-align:center; padding:4px;">
                        <strong style="display:block; color:#0284c7; font-size:14px; margin-bottom:4px;">Coco Valley Richnez Waterpark</strong>
                        <p style="margin:0 0 8px 0; font-size:12px; color:#475569;">315 Molino-Paliparan Road, Paliparan 3, Dasmariñas, Cavite</p>
                        <a href="https://maps.google.com/?q=315+Molino-Paliparan+Road,+Paliparan+3,+Dasmari%C3%B1as,+Cavite" target="_blank" style="display:inline-block; background:#0284c7; color:#fff; font-size:12px; font-weight:600; padding:5px 12px; border-radius:6px; text-decoration:none;">Open in Google Maps ↗</a>
                    </div>
                `).openPopup();
            } catch (err) {
                console.warn("Leaflet map init notice:", err);
            }
        }
    },

    escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    CustomerApp.init();
});

/**
 * ============================================================================
 * Vehicle Parking Permit Register - Mock Dataset (Browser Session Only)
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * NOTE: This file provides realistic sample data aligned with the SRS
 * (Sections 6, 7, 15, 16.2, 18.1, and 20.1). Changes made in mock mode
 * exist only in browser sessionStorage for UI demonstration and are NOT
 * saved to any permanent database.
 */

(function (window) {
  'use strict';

  const STORAGE_KEY = 'vppr_engine2_mock_state_v1';

  const INITIAL_MOCK_DATA = {
    users: [
      {
        userId: 1,
        name: 'Venkatesh Katwe',
        email: 'driver@kletech.edu',
        phone: '9876543210',
        role: 'Driver',
        status: 'Active',
        hasHistory: true,
        assignedZoneId: null,
        createdAt: '2026-10-01T09:00:00'
      },
      {
        userId: 2,
        name: 'Jayaraj Jirankali',
        email: 'jayaraj@kletech.edu',
        phone: '9876543211',
        role: 'Driver',
        status: 'Active',
        hasHistory: true,
        assignedZoneId: null,
        createdAt: '2026-10-03T10:15:00'
      },
      {
        userId: 3,
        name: 'Pradeep Yadahalli',
        email: 'attendant@kletech.edu',
        phone: '9876543212',
        role: 'Parking Attendant',
        status: 'Active',
        hasHistory: true,
        assignedZoneId: 'Z1',
        createdAt: '2026-09-20T08:30:00'
      },
      {
        userId: 4,
        name: 'Campus Admin',
        email: 'admin@kletech.edu',
        phone: '9876543213',
        role: 'Administrator',
        status: 'Active',
        hasHistory: true,
        assignedZoneId: null,
        createdAt: '2026-09-01T08:00:00'
      },
      {
        userId: 5,
        name: 'Sneha Kulkarni',
        email: 'sneha.k@kletech.edu',
        phone: '9845011223',
        role: 'Driver',
        status: 'Inactive',
        hasHistory: true,
        assignedZoneId: null,
        createdAt: '2026-09-12T11:20:00'
      }
    ],

    zones: [
      {
        zoneId: 'Z1',
        code: 'ZONE-A',
        name: 'Zone A - Main Campus Gate',
        location: 'Near Admin Block & Central Library',
        capacity: 8,
        status: 'Active'
      },
      {
        zoneId: 'Z2',
        code: 'ZONE-B',
        name: 'Zone B - Engineering Block',
        location: 'Behind School of Computer Science',
        capacity: 6,
        status: 'Active'
      },
      {
        zoneId: 'Z3',
        code: 'ZONE-C',
        name: 'Zone C - EV & Visitor Bay',
        location: 'East Gate Charging Pavilion',
        capacity: 4,
        status: 'Active'
      }
    ],

    slots: [
      // Zone A
      { slotId: 'S101', zoneId: 'Z1', slotCode: 'A-101', slotType: 'Car', status: 'Occupied' },
      { slotId: 'S102', zoneId: 'Z1', slotCode: 'A-102', slotType: 'Car', status: 'Available' },
      { slotId: 'S103', zoneId: 'Z1', slotCode: 'A-103', slotType: 'Car', status: 'Reserved' },
      { slotId: 'S104', zoneId: 'Z1', slotCode: 'A-104', slotType: 'SUV', status: 'Available' },
      { slotId: 'S105', zoneId: 'Z1', slotCode: 'A-105', slotType: 'SUV', status: 'Unavailable', maintenanceNote: 'Surface repainting in progress' },
      { slotId: 'S106', zoneId: 'Z1', slotCode: 'A-106', slotType: 'Two-wheeler', status: 'Available' },
      { slotId: 'S107', zoneId: 'Z1', slotCode: 'A-107', slotType: 'Two-wheeler', status: 'Occupied' },
      { slotId: 'S108', zoneId: 'Z1', slotCode: 'A-108', slotType: 'Two-wheeler', status: 'Available' },
      // Zone B
      { slotId: 'S201', zoneId: 'Z2', slotCode: 'B-201', slotType: 'Car', status: 'Available' },
      { slotId: 'S202', zoneId: 'Z2', slotCode: 'B-202', slotType: 'Car', status: 'Reserved' },
      { slotId: 'S203', zoneId: 'Z2', slotCode: 'B-203', slotType: 'SUV', status: 'Occupied' },
      { slotId: 'S204', zoneId: 'Z2', slotCode: 'B-204', slotType: 'SUV', status: 'Available' },
      { slotId: 'S205', zoneId: 'Z2', slotCode: 'B-205', slotType: 'Two-wheeler', status: 'Available' },
      { slotId: 'S206', zoneId: 'Z2', slotCode: 'B-206', slotType: 'Two-wheeler', status: 'Unavailable', maintenanceNote: 'Drainage cover repair' },
      // Zone C
      { slotId: 'S301', zoneId: 'Z3', slotCode: 'C-301', slotType: 'Electric Vehicle', status: 'Available' },
      { slotId: 'S302', zoneId: 'Z3', slotCode: 'C-302', slotType: 'Electric Vehicle', status: 'Available' },
      { slotId: 'S303', zoneId: 'Z3', slotCode: 'C-303', slotType: 'Electric Vehicle', status: 'Reserved' },
      { slotId: 'S304', zoneId: 'Z3', slotCode: 'C-304', slotType: 'Car', status: 'Available' }
    ],

    // Exact match with SRS Section 20.1 Sample Tariff Configuration
    tariffs: [
      {
        tariffId: 'T1',
        vehicleType: 'Two-wheeler',
        baseCharge: 20.00,
        hourlyRate: 10.00,
        gracePeriodMinutes: 10,
        version: 'v1.2',
        status: 'Active',
        effectiveFrom: '2026-10-01'
      },
      {
        tariffId: 'T2',
        vehicleType: 'Car',
        baseCharge: 40.00,
        hourlyRate: 20.00,
        gracePeriodMinutes: 10,
        version: 'v1.2',
        status: 'Active',
        effectiveFrom: '2026-10-01'
      },
      {
        tariffId: 'T3',
        vehicleType: 'SUV',
        baseCharge: 60.00,
        hourlyRate: 30.00,
        gracePeriodMinutes: 10,
        version: 'v1.2',
        status: 'Active',
        effectiveFrom: '2026-10-01'
      },
      {
        tariffId: 'T4',
        vehicleType: 'Electric Vehicle',
        baseCharge: 50.00,
        hourlyRate: 20.00,
        gracePeriodMinutes: 15,
        version: 'v1.2',
        status: 'Active',
        effectiveFrom: '2026-10-01'
      }
    ],

    vehicles: [
      {
        vehicleId: 'V1',
        userId: 1,
        registrationNo: 'KA25AB1234',
        type: 'Car',
        makeModel: 'Hyundai i20 Asta',
        colour: 'Polar White',
        ownerName: 'Venkatesh Katwe',
        ownerPhone: '9876543210',
        notes: 'Campus student permit sticker #104'
      },
      {
        vehicleId: 'V2',
        userId: 1,
        registrationNo: 'KA25EV4567',
        type: 'Electric Vehicle',
        makeModel: 'Tata Nexon EV',
        colour: 'Teal Blue',
        ownerName: 'Venkatesh Katwe',
        ownerPhone: '9876543210',
        notes: 'Requires EV charging bay when available'
      },
      {
        vehicleId: 'V3',
        userId: 1,
        registrationNo: 'KA25TW8910',
        type: 'Two-wheeler',
        makeModel: 'Honda Activa 6G',
        colour: 'Matte Grey',
        ownerName: 'Venkatesh Katwe',
        ownerPhone: '9876543210',
        notes: 'Daily commuter scooter'
      },
      {
        vehicleId: 'V4',
        userId: 2,
        registrationNo: 'KA25CD5588',
        type: 'SUV',
        makeModel: 'Mahindra XUV700',
        colour: 'Midnight Black',
        ownerName: 'Jayaraj Jirankali',
        ownerPhone: '9876543211',
        notes: 'Faculty guest pass'
      },
      {
        vehicleId: 'V5',
        userId: 2,
        registrationNo: 'KA25EF2201',
        type: 'Two-wheeler',
        makeModel: 'TVS Apache RTR 160',
        colour: 'Racing Red',
        ownerName: 'Jayaraj Jirankali',
        ownerPhone: '9876543211',
        notes: ''
      }
    ],

    bookings: [
      {
        bookingId: 'BK-2026-101',
        userId: 1,
        vehicleId: 'V2',
        slotId: 'S303',
        arrivalTime: '2026-12-10T19:30',
        departureTime: '2026-12-10T22:00',
        status: 'Confirmed',
        createdAt: '2026-12-10T14:15:00'
      },
      {
        bookingId: 'BK-2026-102',
        userId: 1,
        vehicleId: 'V3',
        slotId: 'S106',
        arrivalTime: '2026-12-11T09:00',
        departureTime: '2026-12-11T13:00',
        status: 'Pending',
        createdAt: '2026-12-10T16:40:00'
      },
      {
        bookingId: 'BK-2026-098',
        userId: 1,
        vehicleId: 'V1',
        slotId: 'S101',
        arrivalTime: '2026-12-10T15:00',
        departureTime: '2026-12-10T20:00',
        status: 'Completed',
        createdAt: '2026-12-10T11:00:00'
      },
      {
        bookingId: 'BK-2026-094',
        userId: 1,
        vehicleId: 'V3',
        slotId: 'S205',
        arrivalTime: '2026-12-08T10:00',
        departureTime: '2026-12-08T12:30',
        status: 'Cancelled',
        createdAt: '2026-12-07T18:20:00'
      },
      {
        bookingId: 'BK-2026-091',
        userId: 1,
        vehicleId: 'V2',
        slotId: 'S301',
        arrivalTime: '2026-12-06T09:00',
        departureTime: '2026-12-06T11:00',
        status: 'Expired',
        createdAt: '2026-12-05T20:00:00'
      },
      {
        bookingId: 'BK-2026-103',
        userId: 2,
        vehicleId: 'V4',
        slotId: 'S103',
        arrivalTime: '2026-12-10T19:45',
        departureTime: '2026-12-10T21:45',
        status: 'Confirmed',
        createdAt: '2026-12-10T15:10:00'
      },
      {
        bookingId: 'BK-2026-104',
        userId: 2,
        vehicleId: 'V5',
        slotId: 'S202',
        arrivalTime: '2026-12-11T10:00',
        departureTime: '2026-12-11T14:00',
        status: 'Pending',
        createdAt: '2026-12-10T17:05:00'
      }
    ],

    sessions: [
      {
        sessionId: 'SES-2026-501',
        vehicleId: 'V1',
        slotId: 'S101',
        bookingId: 'BK-2026-098',
        entryTime: '2026-12-10T15:12:00',
        exitTime: null,
        calculatedFee: 0,
        status: 'Active',
        entryAttendantId: 3,
        exitAttendantId: null
      },
      {
        sessionId: 'SES-2026-502',
        vehicleId: 'V5',
        slotId: 'S107',
        bookingId: null,
        entryTime: '2026-12-10T16:45:00',
        exitTime: null,
        calculatedFee: 0,
        status: 'Active',
        entryAttendantId: 3,
        exitAttendantId: null
      },
      {
        sessionId: 'SES-2026-503',
        vehicleId: 'V4',
        slotId: 'S203',
        bookingId: null,
        entryTime: '2026-12-10T14:30:00',
        exitTime: null,
        calculatedFee: 0,
        status: 'Active',
        entryAttendantId: 3,
        exitAttendantId: null
      },
      {
        sessionId: 'SES-2026-495',
        vehicleId: 'V2',
        slotId: 'S301',
        bookingId: null,
        entryTime: '2026-12-09T09:15:00',
        exitTime: '2026-12-09T12:25:00',
        calculatedFee: 110.00,
        status: 'Closed',
        entryAttendantId: 3,
        exitAttendantId: 3
      },
      {
        sessionId: 'SES-2026-489',
        vehicleId: 'V1',
        slotId: 'S102',
        bookingId: null,
        entryTime: '2026-12-07T10:00:00',
        exitTime: '2026-12-07T12:05:00',
        calculatedFee: 80.00,
        status: 'Closed',
        entryAttendantId: 3,
        exitAttendantId: 3
      }
    ],

    payments: [
      {
        paymentId: 'PAY-2026-701',
        sessionId: 'SES-2026-495',
        receiptNo: 'RCP-2026-1001',
        amount: 110.00,
        discount: 0.00,
        additionalCharges: 0.00,
        method: 'UPI',
        referenceNo: 'UPI-634901283',
        paymentStatus: 'Successful',
        paidAt: '2026-12-09T12:26:00',
        appliedRateSnapshot: {
          vehicleType: 'Electric Vehicle',
          baseCharge: 50.00,
          hourlyRate: 20.00,
          gracePeriodMinutes: 15
        }
      },
      {
        paymentId: 'PAY-2026-702',
        sessionId: 'SES-2026-489',
        receiptNo: 'RCP-2026-1002',
        amount: 80.00,
        discount: 0.00,
        additionalCharges: 0.00,
        method: 'Cash',
        referenceNo: 'CASH-GATE1-88',
        paymentStatus: 'Successful',
        paidAt: '2026-12-07T12:06:00',
        appliedRateSnapshot: {
          vehicleType: 'Car',
          baseCharge: 40.00,
          hourlyRate: 20.00,
          gracePeriodMinutes: 10
        }
      },
      {
        paymentId: 'PAY-2026-703',
        sessionId: 'SES-2026-501',
        receiptNo: null,
        amount: 0.00,
        discount: 0.00,
        additionalCharges: 0.00,
        method: 'Pending',
        referenceNo: '-',
        paymentStatus: 'Pending',
        paidAt: null,
        appliedRateSnapshot: null
      }
    ],

    auditLogs: [
      {
        eventId: 'AUD-101',
        actor: 'Campus Admin',
        actorRole: 'Administrator',
        action: 'TARIFF_UPDATED',
        targetId: 'T4 (Electric Vehicle)',
        timestamp: '2026-12-01T09:30:00',
        reason: 'Updated grace period to 15 minutes per v1.2 schedule'
      },
      {
        eventId: 'AUD-102',
        actor: 'Pradeep Yadahalli',
        actorRole: 'Parking Attendant',
        action: 'SLOT_MARKED_UNAVAILABLE',
        targetId: 'A-105',
        timestamp: '2026-12-09T08:15:00',
        reason: 'Surface repainting in progress'
      },
      {
        eventId: 'AUD-103',
        actor: 'Campus Admin',
        actorRole: 'Administrator',
        action: 'USER_DEACTIVATED',
        targetId: 'Sneha Kulkarni (ID: 5)',
        timestamp: '2026-12-09T14:20:00',
        reason: 'Account deactivated upon graduation; history retained'
      },
      {
        eventId: 'AUD-104',
        actor: 'Pradeep Yadahalli',
        actorRole: 'Parking Attendant',
        action: 'SESSION_ENTRY_RECORDED',
        targetId: 'SES-2026-501 (KA25AB1234)',
        timestamp: '2026-12-10T15:12:00',
        reason: 'Checked in against booking BK-2026-098'
      }
    ],

    notifications: [
      {
        id: 'N1',
        userId: 1,
        type: 'success',
        title: 'Booking Confirmed',
        message: 'Reservation BK-2026-101 for slot C-303 (Zone C) is confirmed.',
        createdAt: '2026-12-10T14:16:00',
        read: false
      },
      {
        id: 'N2',
        userId: 1,
        type: 'info',
        title: 'Active Parking Session',
        message: 'Vehicle KA25AB1234 entered Zone A slot A-101 at 15:12.',
        createdAt: '2026-12-10T15:12:00',
        read: false
      },
      {
        id: 'N3',
        userId: 1,
        type: 'success',
        title: 'Payment Receipt Issued',
        message: 'Receipt RCP-2026-1001 for ₹110.00 (UPI) is available in Parking History.',
        createdAt: '2026-12-09T12:26:00',
        read: true
      }
    ]
  };

  function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      // Ignore sessionStorage access restrictions
    }
    const seeded = cloneData(INITIAL_MOCK_DATA);
    saveState(seeded);
    return seeded;
  }

  function saveState(state) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore sessionStorage quota/security errors
    }
  }

  function resetState() {
    const fresh = cloneData(INITIAL_MOCK_DATA);
    saveState(fresh);
    return fresh;
  }

  window.MockStore = {
    getState: loadState,
    saveState: saveState,
    resetState: resetState,
    getInitialSeed: function () {
      return cloneData(INITIAL_MOCK_DATA);
    }
  };
})(window);

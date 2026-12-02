-- Strawhats Cyber Security - Demo Seed Data
-- Run this AFTER 001_initial_schema.sql in Supabase SQL Editor.
-- Note: Demo users are created in auth.users with dummy identities so you can
-- inspect realistic requests, chats, and internal notes immediately in /admin.

do $$
declare
  v_client_1 uuid := '11111111-1111-4111-8111-111111111111';
  v_client_2 uuid := '22222222-2222-4222-8222-222222222222';
  v_client_3 uuid := '33333333-3333-4333-8333-333333333333';
  v_req_1 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  v_req_2 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
  v_req_3 uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
begin
  -- Demo auth users (non-loginable placeholders for seed rows)
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values
    (
      v_client_1,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'ananya@kaverihandlooms.example',
      '{"full_name":"Ananya Rao","provider":"google"}'::jsonb,
      now() - interval '3 days',
      now() - interval '3 days'
    ),
    (
      v_client_2,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'dr.nair@nairdental.example',
      '{"full_name":"Dr. Karthik Nair","provider":"github"}'::jsonb,
      now() - interval '2 days',
      now() - interval '2 days'
    ),
    (
      v_client_3,
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      'rohan@spiceroute.example',
      '{"full_name":"Rohan Kulkarni","provider":"facebook"}'::jsonb,
      now() - interval '1 day',
      now() - interval '1 day'
    )
  on conflict (id) do nothing;

  insert into public.profiles (id, name, email, avatar_url, provider)
  values
    (v_client_1, 'Ananya Rao', 'ananya@kaverihandlooms.example', null, 'google'),
    (v_client_2, 'Dr. Karthik Nair', 'dr.nair@nairdental.example', null, 'github'),
    (v_client_3, 'Rohan Kulkarni', 'rohan@spiceroute.example', null, 'facebook')
  on conflict (id) do nothing;

  insert into public.requests (
    id,
    client_id,
    business_name,
    website_url,
    test_type,
    notes,
    phone_whatsapp,
    permission_confirmed,
    status,
    internal_notes,
    admin_last_read_at,
    created_at
  )
  values
    (
      v_req_1,
      v_client_1,
      'Kaveri Handlooms Bengaluru',
      'https://kaverihandlooms.example',
      'checkout_payment',
      'Customers report UPI intent fails on Android Chrome after selecting PhonePe.',
      '+91 98450 11223',
      true,
      'report_ready',
      'Reproduced UPI redirect failure on Android 14 Chrome. Gateway callback URL uses http instead of https.',
      now() - interval '2 hours',
      now() - interval '2 days'
    ),
    (
      v_req_2,
      v_client_2,
      'Dr. Nair Dental Clinic Kochi',
      'https://nairdental.example',
      'booking_form',
      'Slot picker sometimes resets when switching dates on mobile Safari.',
      '+91 98951 44556',
      true,
      'testing',
      'Testing on iOS Safari and Pixel Chrome. Need to check WhatsApp confirmation webhook.',
      now() - interval '1 hour',
      now() - interval '1 day'
    ),
    (
      v_req_3,
      v_client_3,
      'Spice Route Cloud Kitchen',
      'https://spiceroute.example',
      'overall_check',
      'New menu page feels slow on 4G connections in Pune.',
      '+91 97654 33221',
      true,
      'new',
      '',
      null,
      now() - interval '30 minutes'
    )
  on conflict (id) do nothing;

  insert into public.messages (
    request_id,
    client_id,
    sender_id,
    sender_role,
    body,
    read_by_admin,
    read_by_client,
    created_at
  )
  values
    (
      v_req_1,
      v_client_1,
      v_client_1,
      'client',
      'Hi! Please check our saree checkout flow first — most orders come via UPI on mobile.',
      true,
      true,
      now() - interval '2 days'
    ),
    (
      v_req_3,
      v_client_3,
      v_client_3,
      'client',
      'Hello, we just launched our weekend catering page and want to be sure the order form works cleanly.',
      false,
      true,
      now() - interval '25 minutes'
    ),
    (
      null,
      v_client_2,
      v_client_2,
      'client',
      'Hi team, before submitting a second clinic branch site, do you test Razorpay booking deposits too?',
      false,
      true,
      now() - interval '15 minutes'
    )
  on conflict do nothing;
end $$;

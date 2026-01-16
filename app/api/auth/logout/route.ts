import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const timestamp = new Date().toISOString();

  try {
    console.log(`[${timestamp}] Logout API: Starting server-side logout`);

    // Create Supabase server client
    const supabase = createClient();

    // Get current user for logging
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const userId = user?.id || 'unknown';

    if (userError) {
      console.error(`[${timestamp}] Logout API: Error getting user:`, userError);
    } else {
      console.log(`[${timestamp}] Logout API: Logging out user ${userId}`);
    }

    // Sign out on server side
    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      console.error(`[${timestamp}] Logout API: Error during signOut for user ${userId}:`, signOutError);
      return NextResponse.json(
        { error: 'Failed to sign out' },
        { status: 500 }
      );
    }

    console.log(`[${timestamp}] Logout API: Successfully signed out user ${userId}`);

    // Clear all auth-related cookies manually
    const authCookieNames = [
      'sb-access-token',
      'sb-refresh-token',
      'sb-auth-token',
    ];

    // Create response
    const response = NextResponse.json(
      { success: true, message: 'Logged out successfully' },
      { status: 200 }
    );

    // Remove all auth cookies
    authCookieNames.forEach(cookieName => {
      response.cookies.set(cookieName, '', {
        path: '/',
        expires: new Date(0),
        maxAge: 0,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
    });

    console.log(`[${timestamp}] Logout API: Cleared auth cookies for user ${userId}`);

    return response;
  } catch (error) {
    console.error(`[${timestamp}] Logout API: Unexpected error during logout:`, error);
    return NextResponse.json(
      { error: 'Internal server error during logout' },
      { status: 500 }
    );
  }
}

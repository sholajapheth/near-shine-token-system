import { NextRequest, NextResponse } from 'next/server';
import { NEAR_CONFIG } from '@/lib/near/config';

// Simple in-memory cache for API route (server-side)
interface ServerCacheEntry {
  data: any;
  timestamp: number;
}

const serverCache = new Map<string, ServerCacheEntry>();
const SERVER_CACHE_TTL = 30000; // 30 seconds server-side cache

// Track rate limit state
let rateLimitUntil = 0;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Check if we're in a rate limit cooldown period
    const now = Date.now();
    if (now < rateLimitUntil) {
      const waitTime = Math.ceil((rateLimitUntil - now) / 1000);
      return NextResponse.json(
        {
          error: {
            message: `Rate limit cooldown active. Please wait ${waitTime} seconds.`,
            code: 'RATE_LIMIT'
          }
        },
        { status: 429 }
      );
    }

    // Create cache key from request body
    const cacheKey = JSON.stringify(body);
    const cached = serverCache.get(cacheKey);
    if (cached && (now - cached.timestamp) < SERVER_CACHE_TTL) {
      return NextResponse.json(cached.data);
    }

    // Proxy the request to NEAR RPC
    const response = await fetch(NEAR_CONFIG.nodeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    // Log response status for debugging
    if (!response.ok && response.status !== 429) {
      console.error('RPC request failed:', {
        status: response.status,
        statusText: response.statusText,
        url: NEAR_CONFIG.nodeUrl,
      });
    }

    // Parse response (even if status is not OK)
    let data;
    try {
      const text = await response.text();
      if (!text) {
        throw new Error('Empty response body');
      }
      data = JSON.parse(text);
    } catch (parseError) {
      // If JSON parsing fails, return error with more details
      console.error('Failed to parse RPC response:', {
        status: response.status,
        statusText: response.statusText,
        url: NEAR_CONFIG.nodeUrl,
        error: parseError,
      });
      return NextResponse.json(
        { 
          error: {
            message: `Failed to parse RPC response: ${response.status} ${response.statusText}`,
            code: 'PARSE_ERROR',
            rpcUrl: NEAR_CONFIG.nodeUrl,
          }
        },
        { status: 500 }
      );
    }

    // Handle rate limiting gracefully - ONLY when we receive an actual 429 status from NEAR RPC
    if (response.status === 429) {
      // Set cooldown period (30 seconds) - only when we actually get a 429 from the RPC
      rateLimitUntil = now + 30000;
      console.log('Rate limit received from NEAR RPC, setting cooldown until:', new Date(rateLimitUntil).toISOString());
      return NextResponse.json(
        { 
          error: {
            message: 'Rate limit exceeded. Please try again in a moment.',
            code: 'RATE_LIMIT'
          }
        },
        { status: 429 }
      );
    }

    // Handle other HTTP errors
    if (!response.ok) {
      return NextResponse.json(
        { 
          error: {
            message: `RPC request failed: ${response.statusText}`,
            code: 'RPC_ERROR'
          }
        },
        { status: response.status }
      );
    }

    // Check for RPC errors in response (top-level error)
    // Note: We do NOT set rateLimitUntil here - only when response.status === 429
    if (data.error) {
      // Log the error for debugging
      console.error('NEAR RPC Error:', {
        code: data.error.code,
        message: data.error.message,
        data: data.error.data,
        httpStatus: response.status
      });
      
      // Return structured error
      // Do NOT set rateLimitUntil here - only actual 429 HTTP status triggers rate limiting
      return NextResponse.json(
        {
          error: {
            message: data.error.message || 'RPC error',
            code: data.error.code || 'RPC_ERROR',
            data: data.error.data
          }
        },
        { status: 200 } // RPC errors are still 200 OK from HTTP perspective
      );
    }

    // Check if result exists
    if (!data.result) {
      console.error('RPC response missing result:', data);
      return NextResponse.json(
        {
          error: {
            message: 'RPC response missing result',
            code: 'INVALID_RESPONSE'
          }
        },
        { status: 200 }
      );
    }

    // Check for errors in result (contract execution errors)
    if (data.result.error) {
      console.error('Contract execution error:', {
        error: data.result.error,
        logs: data.result.logs
      });
      
      // Return structured error
      return NextResponse.json(
        {
          error: {
            message: data.result.error || 'Contract execution failed',
            code: 'CONTRACT_ERROR',
            logs: data.result.logs
          }
        },
        { status: 200 }
      );
    }

    // Cache successful responses
    serverCache.set(cacheKey, {
      data,
      timestamp: now
    });
    
    // Clean up old cache entries periodically
    if (serverCache.size > 100) {
      for (const [key, entry] of serverCache.entries()) {
        if (now - entry.timestamp > SERVER_CACHE_TTL) {
          serverCache.delete(key);
        }
      }
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('RPC proxy error:', error);
    return NextResponse.json(
      { 
        error: {
          message: error.message || 'Failed to proxy RPC request',
          code: 'NETWORK_ERROR'
        }
      },
      { status: 500 }
    );
  }
}

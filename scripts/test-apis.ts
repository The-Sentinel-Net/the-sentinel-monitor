import {
    fetchSentryHazards,
    fetchScoutObjects,
    fetchFireballs,
    fetchNeoWsFeed,
    fetchDonkiCME,
    fetchAPOD
} from '../src/utils/api'

async function runTests() {
    console.log('Testing Sentry...')
    const sentry = await fetchSentryHazards()
    console.log('Sentry result:', sentry ? `Success (${sentry.data?.length} records)` : 'Failed')

    console.log('\nTesting Scout...')
    const scout = await fetchScoutObjects()
    console.log('Scout result:', scout ? `Success (${scout.data?.length} records)` : 'Failed')

    console.log('\nTesting Fireballs...')
    const fireballs = await fetchFireballs()
    console.log('Fireball result:', fireballs ? `Success (${fireballs.data?.length} records)` : 'Failed')

    console.log('\nTesting NeoWs...')
    const neows = await fetchNeoWsFeed('2025-02-19')
    console.log('NeoWs result:', neows ? `Success (${neows.element_count} objects found)` : 'Failed')

    console.log('\nTesting DONKI...')
    const donki = await fetchDonkiCME('2025-01-01')
    console.log('DONKI result:', donki ? `Success (${donki.length} records)` : 'Failed')

    console.log('\nTesting APOD...')
    const apod = await fetchAPOD()
    console.log('APOD result:', apod ? `Success (${apod.title})` : 'Failed')
}

runTests().catch(console.error)

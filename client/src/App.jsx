import React, { useState, useEffect } from 'react';
import Map, { Marker, Popup } from 'react-map-gl';
import maplibregl from 'maplibre-gl';
import { 
  SignedIn, 
  SignedOut, 
  SignInButton, 
  UserButton,
  useAuth
} from '@clerk/clerk-react';

import 'maplibre-gl/dist/maplibre-gl.css';

import { listLogEntries } from './API';
import LogEntryForm from './LogEntryForm';

const App = () => {
  const [logEntries, setLogEntries] = useState([]);
  const [showPopup, setShowPopup] = useState({});
  const [addEntryLocation, setAddEntryLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRating, setFilterRating] = useState(0);
  const [viewState, setViewState] = useState({
    latitude: 20,
    longitude: 0,
    zoom: 2
  });

  const { getToken, isLoaded, isSignedIn } = useAuth();

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`
      );
      const data = await response.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        setViewState({
          ...viewState,
          latitude: parseFloat(lat),
          longitude: parseFloat(lon),
          zoom: 12,
        });
        setSearchQuery('');
      }
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const getEntries = async () => {
    try {
      const token = await getToken();
      if (token) {
        const entries = await listLogEntries(token);
        if (Array.isArray(entries)) {
          setLogEntries(entries);
        }
      }
    } catch (error) {
      console.error('Error fetching entries:', error);
    }
  };

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      getEntries();
    } else {
      setLogEntries([]);
    }
  }, [isLoaded, isSignedIn]);

  const showAddMarkerPopup = (event) => {
    if (!isSignedIn) return;
    const { lng, lat } = event.lngLat;
    setAddEntryLocation({
      latitude: lat,
      longitude: lng,
    });
  };

  const filteredEntries = logEntries.filter(entry => (entry.rating || 0) >= filterRating);

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      <Map
        {...viewState}
        onMove={evt => setViewState(evt.viewState)}
        style={{ width: '100%', height: '100%' }}
        mapLibre={maplibregl}
        mapStyle="https://tiles.basemaps.cartocdn.com/gl/voyager-gl-style/style.json"
        onDblClick={showAddMarkerPopup}
        doubleClickZoom={false}
      >
        {
          filteredEntries.map(entry => (
            <React.Fragment key={entry._id}>
              <Marker
                latitude={entry.latitude}
                longitude={entry.longitude}
                anchor="bottom"
              >
                <div
                  className="cursor-pointer transition-transform hover:scale-125"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowPopup({
                      [entry._id]: true,
                    });
                  }}
                >
                  <svg
                    className="w-8 h-8 text-yellow-500 drop-shadow-sm"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                  </svg>
                </div>
              </Marker>
              {
                showPopup[entry._id] ? (
                  <Popup
                    latitude={entry.latitude}
                    longitude={entry.longitude}
                    closeButton={true}
                    closeOnClick={false}
                    onClose={() => setShowPopup({})}
                    anchor="top" >
                    <div className="p-4 min-w-[200px] max-w-[300px] bg-white text-slate-800">
                      {entry.image && (
                        <img 
                          src={entry.image} 
                          alt={entry.title} 
                          className="w-full h-32 object-cover rounded-lg mb-2"
                        />
                      )}
                      <h3 className="font-bold">{entry.title}</h3>
                      <p className="text-sm mt-1 mb-2">{entry.comments}</p>
                      <div className="flex gap-1">
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className={i < (entry.rating / 2) ? "text-yellow-400" : "text-gray-300"}>★</span>
                        ))}
                      </div>
                    </div>
                  </Popup>
                ) : null
              }
            </React.Fragment>
          ))
        }
        {
          addEntryLocation ? (
            <>
            <Marker
              latitude={addEntryLocation.latitude}
              longitude={addEntryLocation.longitude}
              anchor="bottom"
            >
              <svg
                className="w-10 h-10 text-red-600 animate-pulse"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
              </svg>
            </Marker>
            <Popup
              latitude={addEntryLocation.latitude}
              longitude={addEntryLocation.longitude}
              closeButton={true}
              closeOnClick={false}
              onClose={() => setAddEntryLocation(null)}
              anchor="top" >
              <div className="p-0 bg-white rounded-lg shadow-xl overflow-hidden">
                <SignedIn>
                  <LogEntryForm 
                    onClose={async () => {
                      setAddEntryLocation(null);
                      getEntries();
                    }} 
                    location={addEntryLocation} 
                    getToken={getToken}
                  />
                </SignedIn>
                <SignedOut>
                  <div className="p-4 text-center">
                    <p className="text-sm font-medium text-gray-600">Please sign in to add an entry.</p>
                  </div>
                </SignedOut>
              </div>
            </Popup>
            </>
          ) : null
        }
      </Map>

      {/* Floating Logo (Minimal) */}
      <div className="absolute top-6 left-6 z-50 pointer-events-none bg-white/80 px-4 py-2 rounded-xl backdrop-blur-sm shadow-sm border border-slate-200">
        <h1 className="text-xl font-black text-blue-600">Travelog</h1>
      </div>

      {/* Search Bar */}
      <div className="absolute top-6 right-6 z-50 flex flex-col gap-2 items-end">
        <form onSubmit={handleSearch} className="flex bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200 overflow-hidden ring-4 ring-black/5">
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find a city..."
            className="px-5 py-2.5 text-sm bg-transparent outline-none w-48 focus:w-72 transition-all font-medium text-slate-700"
          />
          <button type="submit" className="px-5 bg-slate-900 text-white hover:bg-black transition-colors active:scale-95">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
        </form>

        {/* Rating Filter Pill */}
        <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-lg border border-slate-200 flex items-center gap-3">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Min Rating</span>
          <select 
            value={filterRating}
            onChange={(e) => setFilterRating(Number(e.target.value))}
            className="bg-transparent text-sm font-bold text-blue-600 outline-none cursor-pointer"
          >
            <option value="0">All</option>
            <option value="2">★ 1+</option>
            <option value="4">★ 2+</option>
            <option value="6">★ 3+</option>
            <option value="8">★ 4+</option>
            <option value="10">★ 5</option>
          </select>
        </div>
      </div>

      {/* Floating Auth Controls at Bottom Right */}
      <div className="absolute z-50 bottom-8 right-8 flex flex-col items-center">
        {isLoaded && (
          <>
            <SignedOut>
              <SignInButton mode="modal">
                <button className="px-6 py-3 font-bold text-white bg-blue-600 rounded-2xl shadow-2xl hover:bg-blue-700 transition-all active:scale-95">
                  Sign In
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <div className="bg-white p-1.5 rounded-2xl shadow-2xl border border-slate-200 hover:scale-110 transition-transform cursor-pointer">
                <UserButton afterSignOutUrl="/" />
              </div>
            </SignedIn>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
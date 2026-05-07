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
  const [viewState, setViewState] = useState({
    latitude: 20,
    longitude: 0,
    zoom: 2
  });

  const { getToken, isLoaded, isSignedIn } = useAuth();

  const getEntries = async () => {
    try {
      const token = await getToken();
      if (token) {
        const entries = await listLogEntries(token);
        setLogEntries(entries);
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

  return (
    <div className="relative w-screen h-screen bg-white">
      {/* Basic Stable Navbar */}
      <nav className="absolute z-50 top-0 left-0 w-full flex items-center justify-between px-6 py-4 bg-white border-b border-gray-200">
        <h1 className="text-2xl font-bold text-blue-600">Travelog</h1>
        
        <div className="flex items-center gap-4">
          <SignedOut>
            <SignInButton mode="modal">
              <button className="px-4 py-2 text-sm font-bold text-white bg-blue-600 rounded">
                Sign In
              </button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </nav>

      <Map
        {...viewState}
        onMove={evt => setViewState(evt.viewState)}
        style={{ width: '100vw', height: '100vh' }}
        mapLibre={maplibregl}
        mapStyle="https://demotiles.maplibre.org/style.json"
        onDblClick={showAddMarkerPopup}
        doubleClickZoom={false}
      >
        {
          logEntries.map(entry => (
            <React.Fragment key={entry._id}>
              <Marker
                latitude={entry.latitude}
                longitude={entry.longitude}
                anchor="bottom"
              >
                <div
                  className="cursor-pointer"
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
                    <div className="p-4 min-w-[200px] max-w-[300px] bg-white">
                      {entry.image && (
                        <img 
                          src={entry.image} 
                          alt={entry.title} 
                          className="w-full h-32 object-cover rounded-lg mb-2"
                        />
                      )}
                      <h3 className="font-bold text-gray-900 leading-tight">{entry.title}</h3>
                      <p className="text-sm text-gray-600 mt-1">{entry.comments}</p>
                      <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-gray-400">
                          {new Date(entry.visitDate).toLocaleDateString()}
                        </span>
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
              <div>
                <svg
                  className="w-10 h-10 text-red-600"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
              </div>
            </Marker>
            <Popup
              latitude={addEntryLocation.latitude}
              longitude={addEntryLocation.longitude}
              closeButton={true}
              closeOnClick={false}
              onClose={() => setAddEntryLocation(null)}
              anchor="top" >
              <div className="p-0 bg-transparent">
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
                  <div className="p-4 bg-white rounded-lg shadow-xl">
                    <p className="text-sm font-medium text-gray-600">Please sign in to add an entry.</p>
                  </div>
                </SignedOut>
              </div>
            </Popup>
            </>
          ) : null
        }
      </Map>
    </div>
  );
}

export default App;
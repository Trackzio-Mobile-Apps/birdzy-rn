Birdzy — Product Requirements Document
1. Product Overview
Birdzy is a bird identification and discovery app for birdwatchers and enthusiasts. Users can identify birds using photographs, sound recordings or a questionnaire based on their observations.
The app also enables users to explore bird species and nearby sightings, access detailed bird information and sounds, organise identified and wishlisted birds, and manage personal sound recordings. Users can ask bird-related questions through Ask AI, discover featured birds and share their observations with the community.
Birdzy offers free and premium access, with usage limits and feature restrictions applicable to free users.
2. Feature & Module Inventory
2.1 Home
First-time user guidance and navigation
Search and identification entry points
Explore Near You
Your Bird Corner: Bird of the Day, Ask AI and Bird Sound Library
Subscription promotions and Our Other Apps
Popup Display Logic
1. Subscription Popup
Applicable only to free users.
First displayed on the 2nd app open, followed by every 5th app open (2, 7, 12, 17, etc.).
Also displayed when users reach a free usage limit and tap the Upgrade button.
2. Notification Permission Popup
Displayed only if notification permissions are not enabled.
Follows the same frequency as the subscription popup (2, 7, 12, 17, etc.).
If both popups are scheduled for the same app open, the notification popup is displayed after the subscription popup is dismissed.
3. Rate Us Popup
First displayed after 7 days, followed by every 5th app open.
If the user provides a 5-star rating, the popup stops appearing.
If the user provides a rating between 1 and 4 stars, the popup stops appearing only after they submit feedback.
If feedback is not submitted, the popup continues to follow its regular frequency.
4. Bird of the Day Popup
Eligible to appear from the 3rd app open onwards.
Displayed a maximum of once per day.
Not displayed simultaneously with the subscription or permission popups.
5. Popup Priority
When multiple popups are eligible to appear at the same time, the following priority order is followed:
Subscription
Notification Permission
Location Permission
Rate Us
Bird of the Day
6. Popup Deferral Logic
When multiple popups are eligible, the higher-priority popup is displayed first.
The deferred popup is displayed either after the preceding popup is dismissed or the next time the user returns to the Home screen.
Exception: Rate Us and Bird of the Day do not block or defer each other and can appear simultaneously.
2.2 Bird Identification
Identification by Photo: image capture/upload, image preparation and Top 5 Matches
Identification by Sound: recording, cropping, location selection, possible matches and saving recordings
Step-by-Step Identification: questionnaire, possible matches and updating answers
Users are prompted to provide their current or custom location across all three bird identification methods
Location is optional for Identification by Photo & Sound, and users can proceed without providing it. However, location is mandatory for Step-by-Step Identification, as it is the first question in the questionnaire and none of the questions are skippable in v1
Unsuccessful identification, reporting and feedback
2.3 Bird Details
Bird information, images, calls and songs
Personal recordings
Wishlist and collection actions, sharing, reporting and editing identified bird details
2.4 Explore Near You
Current location and custom location search
Spotted Now and Year-round
Map exploration, clusters and individual bird markers
Selected-area context, filters and empty states
2.5 Bird Sound Library & Recordings
Identified and unknown recordings
Search, filters, playback and recording management
Retrying identification and recording storage limits
2.6 Catalogue
Browsing, searching and filtering bird species
Bird Details and Wishlist
2.7 Collection
Identified, Wishlist and custom collections
Creating, renaming and deleting custom collections
Managing birds within collections
Bird Sound Library access
Moving birds from one collection to another
2.8 Ask AI
Suggested questions, text and image input
In-use onboarding
2.9 Community Feed
Community posts and My Posts
Creating, editing, deleting and reporting posts
Likes, comments, replies and sharing
Community notifications and rules
2.10 Subscription
Subscription plans and free trials
Free vs premium access, entry points and paywalls
Promotional offers, purchase and subscription management



3. Home
3.1 First-Time User Experience & Navigation
First-time users are introduced to Catalogue, Identifier, Feed and Collection through contextual tooltips. The bottom navigation provides access to Home, Catalogue, Identifier, Feed and Collection.
Tooltip Behaviour (V1):
Tooltips are shown to new users after sign-up or when continuing as a guest.
They appear sequentially in the following order: Catalogue → Identifier → Collection → Feed.
Users can navigate using Back and Next.
The Skip option is available only on the first tooltip.
The final tooltip has a Got it button to complete the walkthrough.
Tapping outside the tooltip dismisses the entire walkthrough and marks it as completed.
If users close the app midway without completing or dismissing the walkthrough, it restarts from the first tooltip in the next session.
Once completed or dismissed, the walkthrough is not displayed again across subsequent app sessions.
Selecting the central Identifier option opens the identification method selection: Identify by Sound, Identify by Photo or Step-by-Step Identify.
3.2 Home Screen & Entry Points
The Home screen provides direct access to the following functionalities:
Section
Available functionality
Search
Search for birds and access filters (see Catalogue).
Bird Identification
Identify by Photo, Identify by Sound and Step-by-Step Identification.
Explore Near You
Explore Map, Spotted Now and Year-round, with respective bird counts when location is available.
Your Bird Corner
Bird of the Day, Ask AI and Bird Sound Library.
Our Other Apps
Browse featured apps, view all available apps and access the option to get an app.


When location access is unavailable, Explore Near You displays Enable Location instead of Explore Map. In this case users will be asked to enable location access or choose a custom location.
3.3 Bird of the Day
Users are presented with a featured bird, including its image, common name and scientific name. Users can view the Bird Details, refresh to discover another featured bird or close the feature. The Bird Details page also provides a Show More Birds option. Access is subject to the limits specified under Subscription.
3.4 Free vs Premium Home Experience
Non-Pro User
Pro User
Go Pro option
You're Pro status
Standard profile picture
Profile picture with premium badge
Subscription promotional banner and dismissible discount reminder
No subscription promotions


The discount frequency that is currently followed is 24 hours active, followed by 24 hours inactive. 	The active/inactive cycle repeats.
Limited-time offers display a countdown. Users can access the subscription flow through Subscribe Now or the standard upgrade banner. Other functionalities follow the same structure, subject to applicable premium restrictions.
Current Subscription Banner Behaviour (V1)
The Home screen has two subscription banners:
Banner
Current Behaviour
Inline promotional banner
Displays a discount banner when the offer is active and a standard upgrade banner when the offer is inactive.
Sticky bottom banner
Displays a countdown and provides an entry point to the subscription screen.

Display & Dismissal Logic
Both banners can appear simultaneously for free users.
Both banners can be dismissed using the close (×) button.
The inline banner can reappear when the Home screen is reopened.
The sticky banner is intended to remain hidden for the current session. However, it may currently reappear if the Home screen reloads within the same session.
All subscription banners are hidden for premium users, including users with an active free trial recognised as a premium subscription.
Discount Logic
The discount follows a repeating cycle of 24 hours active and 24 hours inactive, starting from the user's first app launch.
Dismissing either banner does not cancel the active offer or interrupt the countdown.
When the offer expires, the inline discount banner changes to the standard upgrade banner, provided it has not been dismissed.
The sticky banner continues displaying the remaining time in the current offer cycle.
Users can still access the discount through the subscription screen while the offer is active, even if they have dismissed the banners.
4. Bird Identification
4.1 Identification by Photo
Users can capture a photograph using their camera or upload an existing image from their gallery.
One image is mandatory, and a second image is optional. (In v1 users will be adding only 1 picture)
Users can crop, zoom, retake or remove images before proceeding with identification.
Users can enable location access to improve identification accuracy.
Free users have 30 scans, while premium users have unlimited scans.
Identification Results
Once identification is completed, the application displays the Top 5 Matches. Users can play the associated bird sounds, add birds to their Wishlist or view individual Bird Details to determine the correct match. Upon finding the correct bird, users can add it to their collection.
Unsuccessful Identification
Scenario
Available action
The application is unable to identify the bird.
Retake the photo or use Ask AI to describe the bird.
Matches are displayed, but none correspond to the bird encountered.
Report No Matches.


Users can also report individual identification results and provide feedback on the accuracy of a match.
4.2 Identification by Sound
Users can identify birds by recording their sounds using the device's microphone.
Users can start, pause, resume and stop the recording.
Users can enable location access or provide a custom location to improve identification accuracy.
Location cannot be added or changed while recording is in progress. Once recording ends (manually or automatically), users can add or change the location on the cropping and playback page.
The minimum recording duration is 10 seconds (stop button is disabled below 10 sec) and the maximum is 1 minute. The recording automatically stops when it reaches the 1-minute limit.
Once recording stops (manually or automatically), users are taken to the cropping step. Cropping is mandatory before identification.
Cropping is based on predefined audio durations (currently we have 10s, 15s and 25s). Users can move the selected portion across the recording and play back the cropped audio before proceeding with identification.
Identification Results
The application displays the recorded audio along with the Top 5 possible matches. Users can replay their recording, listen to the sounds of the suggested birds and view their Bird Details to determine the correct match.
Upon confirming the bird and adding it to their collection:
The bird is added to the Identified collection (can't be deselected). Identified collection is automatically selected when a user attempts to add the identified Bird to collection along with this user is also allowed to create personalised collections and can choose to add it to multiple collections.
The associated sound recording is automatically saved to the Bird Sound Library under the Known tab.
Unsuccessful Identification
Scenario
Available action
No matches are found.
Enable location and retry identification, or save the recording.
Matches are found, but none correspond to the bird encountered.
Report No Matches or save the recording.


Recordings saved without an identified bird are categorised under Unknown in the Bird Sound Library. Users can also add optional notes to their recordings for future reference.
4.3 Step-by-Step Identification
When a clear photograph or sound recording is unavailable, users can identify birds by answering three questions based on their observations. Questions cannot be skipped.
Location: Where the bird was spotted — current location or custom location.
Date: When the bird was spotted.
Size: Approximate size of the bird.
Identification Results
Once the questionnaire is completed, the application displays up to 25 possible bird matches based on the user's responses. Five birds are displayed initially, and users can choose See More or See Less.
Reviewing and Updating Answers
Along with the possible matches, users are presented with a summary of their answers. Users can edit individual answers without restarting the entire questionnaire. The previously selected answer is retained when editing, and updating an answer refreshes the identification results.
Unsuccessful Identification
Scenario
Available action
No matches are found.
Try Again to restart the questionnaire from the first question, or Chat with AI.
Matches are found, but none correspond to the bird encountered.
Report No Matches.


In ~v2 we will plan to ‘Add bird manually’ in both the scenarios for unsuccessful identifications. Currently we don't support manual addition.
5. Bird Details
Users can access Bird Details through identification results, Catalogue, Explore Near You, Collection, Bird Sound Library and Bird of the Day.
5.1 Bird Information Bird Fields
Section
Information displayed
Basic Information
Bird images, common name and scientific name
Calls & Songs
Available bird calls, songs and personal recordings
Overview
Species summary, Wikipedia reference, scientific classification, location, size, colours and family
Bird Characteristics
Size, shape and silhouette, beak, tail shape and leg/feet characteristics
Behaviour
Feeding behaviour, flight pattern, vocal behaviour, territoriality and social behaviour
Feeding & Diet
Diet type and feeding style
Breeding & Nesting
Breeding season, nest type, nesting material and parental care
Migration
Resident or migratory status, migration information and seasonal presence


Free users have access to limited bird information, while premium users can access the complete details.
5.2 Calls & Songs
Users can listen to the sounds associated with a bird species, categorised into calls and songs.
Bird song: A longer, musical tune a bird uses to attract a mate or claim its territory.
Bird call: A short, simple sound a bird makes for everyday communication, such as warning of danger or staying in touch with its group.
In the details page when we show calls and songs section, we will display 2 sounds in a non-expanded state (a call and a song , there is no order associated for now) and when they expand we show all the calls and all the songs listed together. (First calls and then the songs)
Personal recordings associated with the bird are displayed alongside existing bird calls and songs, distinguished by the ‘My Recording label’.
The View All option allows users to access the complete list of sounds associated with the species.
5.3 Actions on Bird Details
Depending on where Bird Details is accessed from and whether the bird has already been saved, users can:
Add or remove the bird from Wishlist.
Add the bird to one or more collections.
Remove the bird from a collection.
Share bird information. (In v1 we will be sharing only the app link, this is expected behaviour for all ‘share’ action)
Report bird information or identification results.
Edit personally ‘identified’ bird details. This option will be available in 2 screens only (Identification -> view details screen’ and Bird details through collection)
6. Explore Near You
6.1 Entry Points & Location Selection
Users can access Explore Near You from two modules:
Home
Catalogue
Both entry points follow the same flow based on the user's location permission status.
Location Permission Granted
Users are taken directly to the Explore Near You screen, where the map and bird results corresponding to their current location are displayed.
Location Permission Not Granted
Users are presented with a popup containing three options:

Option
Behaviour
Current Location
Prompts users to grant location access and displays bird results based on their current location.
Custom Location
Allows users to search for and select a location before displaying the corresponding bird results.
Not Now
Takes users to the Explore Near You screen without any location or bird results. Users are prompted to enable location access or search for a location using the search bar.

Users can change their location at any time using the location search bar or the Current Location option.
6.2 Exploring Nearby Birds
Once a location is selected, the application displays a map along with the bird species associated with that area.
Category
Description
Spotted Now
Birds spotted in the selected area during the current month.
Year-round
Birds found throughout the year in the selected area.


Both tabs use the same map, and the respective bird counts are displayed alongside each category. Users can listen to bird sounds, add birds to their Wishlist and access individual Bird Details.
6.3 Map Exploration
The map supports two viewing modes: Compact Map View and Expanded Map View.
6.3.1 Compact Map View
This is the default view when users enter Explore Near You.
The map is displayed alongside the location search bar, filters and bird grid.
Bird results are displayed under the Spotted Now and Year-round tabs.
Selecting a cluster updates the bird grid and the respective bird counts.
Users can expand the map for a larger view.
6.3.2 Expanded Map View
Users can expand the map while retaining access to location search, zooming, panning and the Current Location option.
Scenario
Behaviour
No cluster selected
The map occupies the available screen space without displaying bird cards.
Cluster selected
A Birds in This Area section appears at the bottom, displaying the bird count and a horizontally scrollable list of birds. If any card is clicked then it will display the cards detail page (users can wishlist, and option to navigate back) 
Individual bird marker selected
A preview card of the corresponding bird is displayed at the bottom of the map.

Selecting View All from the Birds in This Area section opens a dedicated screen where users can browse, search and filter birds associated with the selected area.
Users can collapse the map to return to the compact view.
6.3.3 Zooming & Panning
Users can zoom in, zoom out and pan across the map in both viewing modes.
Zooming out groups nearby bird sightings into larger clusters.
Zooming in progressively separates clusters into smaller clusters and eventually individual bird markers.
There is no limit on how far users can pan across the map.
Selecting Current Location recentres the map to the user's current location and updates the results accordingly.
6.3.4 Cluster Formation & Representation
Bird sightings are grouped and represented as numbered circular clusters.
The number displayed on a cluster represents the count of bird sightings grouped within it.
The selected cluster is highlighted to distinguish it from unselected clusters.
6.3.5 Cluster Selection Behaviour
Initially no cluster is selected in the search result, a selection is made after a user clicks on a hotspot/ cluster
When a user selects a cluster, it turns orange, and the bird grid below updates to display birds relevant to the selected cluster.
Selecting another cluster deselects the previous cluster and updates the bird grid accordingly.
Selecting an already-selected cluster deselects it and restores the bird results for the originally searched location.
Behaviour when zooming into a selected cluster:
If a selected cluster splits into smaller clusters while zooming in, the child clusters remain unselected.
The bird grid continues to display results from the previously selected parent cluster.
Selecting a child cluster replaces the previous selection and updates the bird grid accordingly.
6.3.6 Individual Bird Markers
Upon zooming in further, individual bird sightings are displayed as bird markers. Selecting a bird marker highlights the marker and displays a preview card containing the corresponding bird's information. Users can select the preview card to access Bird Details.
6.3.7 Selected-Area Context
The Current Location section displays the location or selected area to which the bird results belong.
Manually panning or zooming does not change the selected location.
Selecting a different cluster, searching for a new location or using Current Location updates the selected-area context and corresponding bird results.
6.4 Filters
Users can refine the displayed bird results using filters. Bird Fields
6.5 Empty States 
The application handles two distinct empty states based on whether a location has been provided and whether bird sightings are available.
6.5.1 No Location Provided
This state is displayed when users select Not Now in the location selection popup.
No bird results or clusters are displayed.
Users are prompted to enable current location access or search for a custom location using the search bar.
6.5.2 No Bird Sightings Found
This state is displayed when users provide a current or custom location, but no bird sightings are available.
The map is displayed without any bird sighting clusters.
If no bird sightings are available within the selected area, the application displays an empty state encouraging users to explore nearby areas or search for a different location.
7. Bird Sound Library & Recordings
Users can access the Bird Sound Library from Home or Collection.
7.1 Bird Sound Library
The saved recordings are categorised into two tabs:
Category
Description
Identified
Recordings associated with a successfully identified bird.
Unknown
Recordings for which the user has not identified or confirmed a bird.


Users can search and filter their recordings.
Each recording displays its name, recording date, time and location, if available. Identified recordings additionally display the associated bird's image, common name and scientific name.
7.2 Identified Recordings
When a bird is successfully identified through sound identification and added to a collection, the associated cropped recording is automatically saved to the Bird Sound Library.
Users can play the recording directly from the library or access the corresponding Bird Details. Personal recordings are also displayed alongside the existing bird calls and songs on the Bird Details page, distinguished by the My Recording label.
7.3 Unknown Recordings
Users can save recordings even when they are unable to identify the bird. Previous possible matches are not retained when a recording is saved under Unknown.
Users can perform the following actions on unknown recordings:
Play the recording and seek through the audio using the spectrogram.
Rename or delete the recording.
Add or edit notes.
Retry identification.
7.3.1 Retrying Identification
Method
Functionality
Crop Recording
Crop the existing recording and attempt sound identification again.
Step-by-Step Identification
Answer questions about the bird to find possible matches.


Once the correct bird is identified and added to a collection, the recording associated with that bird is added to the ‘Identified’ tab. But in v1 this recording will still be in the Unknown tab as well.
7.4 Recording Storage Limit
Free users can save up to 20 recordings.
Premium users have unlimited recording storage.
Once the storage limit is reached, free users are prompted to upgrade to premium.
7.5 Empty State
If the user has no saved recordings, the application provides an entry point to initiate the standard Identification by Sound flow.
8. Catalogue
Users can access Catalogue through the bottom navigation.
8.1 Browsing Birds
Birds are organised into different categories, currently (v1) we have - All, Raptors, Songbirds & Water birds, with the respective bird counts displayed.
Each bird card displays:
Bird image
Common name
Scientific name
Bird sound playback option
Wishlist option
Selecting a bird allows users to access Bird Details. Users can also access Explore Near You directly from Catalogue.
8.2 Search
Users can search for birds by entering their names through the search functionality available on Home and Catalogue. (Fuzzy search is implemented)
8.3 Filters
Users can narrow down the bird results based on various characteristics and select multiple filter values across different categories. Same filters
8.4 Wishlist
Users can add birds to their Wishlist directly from bird cards or through the Bird Details page. Wishlisted birds can be accessed under the Wishlist section of Collection. Users can also remove previously wishlisted birds.
8.5 Empty States
Scenario
Application behaviour
No data available in a category
Displays a message indicating that data is currently unavailable.
No matching search results
Prompts the user to try a different search query.


9. Collection
Users can access Collection through the bottom navigation.
9.1 Types of Collections
The application provides two default collections and allows users to create additional custom collections.(2 for free, unlimited for premium)
Collection
Description
Identified
Stores birds identified and saved by the user through the available identification methods.
Wishlist
Stores birds wishlisted by the user across the application.
Custom Collection
Allows users to organise birds into personalised collections.

Each collection displays its name, bird count, preview images and recency information.
Collection Limits
Functionality
Free User
Premium User
Default collections
Identified and Wishlist
Identified and Wishlist
Custom collections
2 additional collections
Unlimited
Collection storage
50 specimens across all collections, including Wishlist
Unlimited

Each specimen is counted separately towards the collection storage limit. For example, adding the same bird to three collections is counted as three entries.  
9.2 Adding Birds to Collections
Once a user identifies a bird and selects Add to Collection, the application displays the available collections.
Identified is automatically selected and cannot be deselected.
Wishlist and existing custom collections are displayed with checkboxes, allowing users to select one or more additional collections.
Users can create a new custom collection using the + Add New option, subject to their subscription limits.
Upon confirmation, the bird is added to all selected collections as separate specimens.
Collection selection is available only during the initial identification and saving process. Users cannot add an already-saved specimen to another custom collection later.  
Moving specimens between collections is not supported in V1.
9.3 Identified Collection
Users can access their identified and saved birds through this collection.
Categorisation of identified birds based on their identification method — By Sound, By Image and Step-by-Step — is planned for V2. Right now there is no separation. 
9.4 Wishlist
Users can add birds to their Wishlist from Catalogue, identification results, Explore Near You, Bird Details or during the Add to Collection flow.
Users can view and remove previously wishlisted birds.
9.5 Custom Collections
Users can create personalised collections by providing a collection name.
Collection names must be unique.
Users can rename existing custom collections.
Users can delete custom collections after confirming the action.
The default Identified and Wishlist collections cannot be renamed or deleted.
9.6 Managing Birds Within Collections
Users can search and filter birds within all collection types. Sorting is not supported in V1.
Upon accessing a specimen's Bird Details page from a collection, users can perform the following actions through the meatball menu:
Action
Identified
Wishlist
Custom Collection
Edit Individual Specimen
✓
—
✓
Share
✓
✓
✓
Report
✓
✓
✓
Remove from Collection
✓
—
✓
Remove from Wishlist
—
✓
—

Individual Specimen Behaviour
When a bird is added to multiple collections, each collection contains a separate, independent specimen.
Editing a specimen in one place edits in all places. Removing a specimen from any collection, including Identified, does not remove its associated specimens from other collections.  
In V1, the Share action shares only the application link.
9.7 Empty Collections
If a custom collection does not contain any birds, users are provided with an Add a Bird option, which initiates the Identification flow - same Choose a Method sheet in the home navigation bar flow -  (Sound / Photo / Step-by-step).
9.8 Bird Sound Library
Users can directly access the Bird Sound Library from the Collection screen to view and manage their saved recordings.
10. Ask AI
Users can access Ask AI from Home or when photo-based or step-by-step identification is unsuccessful.
10.1 Initiating a Conversation
Suggested Questions: Select from predefined bird-related questions displayed on the initial screen. 
Suggested Questions:
Which bird can mimic human speech the best?
Can birds predict changes in weather?
Which bird is considered the smartest?
Why do flamingos turn pink?


Text Input: Enter a custom question or describe a bird they have encountered.
Image Input: Capture a photograph using the camera or upload an existing image from the gallery and ask questions related to the image.
10.2 In-use Onboarding
Contextual tooltips introduce users to the text and image-based interaction options, helping them understand how to use the AI assistant.
11. Community Feed
Users can access Feed through the bottom navigation.
11.1 Browsing the Feed
Tab
Description
All
Displays posts shared by the community.
My Posts
Displays posts created by the user.


Each post displays the author's name, profile picture, time of posting, title, description, attached images and engagement counts, wherever applicable.
Users can like, comment on and share posts directly from the Feed or access the individual post details. Share posts should share the posts (Attached image(s) and the title of the post, if available) and our Birds app links (ios + android)
11.2 Creating a Post
Users can create a post by providing a title, description and optional images.
Posts can be text-only or contain single or multiple images (limited to 2 images/ post for now).
Images can be captured using the camera or uploaded from the gallery.
Users can crop, edit or remove images before publishing the post.
Free users can create one post per day, while premium users can create unlimited posts.
Once published, the post is available in the community Feed and under My Posts.
11.3 Comments & Replies
Users can:
Add comments to a post.
Like comments.
Reply to comments.
Expand or collapse comment replies.
The available actions differ based on comment ownership.
Own Comments
Other Users' Comments
Edit, Copy, Delete
Copy, Report


11.4 Post Management
Post Owner
Post Viewer
Edit post, Delete post
Report post


When reporting a post, users can provide a message describing the issue and submit the report. This reported post  will be hidden to the particular user and also it will be shown in admin dashboard.
11.5 Community Notifications
Users can access community-related notifications through the Feed. Notifications are displayed for interactions such as likes and comments received on the user's posts, along with the corresponding user information and time of interaction.
Multiple likes received on a post can be grouped into a single notification.
11.6 Community Rules
The guidelines cover:
Respectful communication
Staying on topic
Avoiding harmful content
Crediting original sources
Protecting privacy
Encouraging learning
Reporting inappropriate content
Users can access the Community Rules at any time from the Feed.
12. Subscription
12.1 Subscription Plans
Plan
Prices
Billing Type
Free Trial
Weekly
₹430
-
$4.49
-
Recurring weekly payment
3 days
Yearly
₹2850
₹1425 (50% off)
$29.99
$14.99 (50% off)
Recurring annual payment
7 days
Lifetime
₹5300
₹2650 (50% off)
$54.99
$27.99 (50% off)
One-time payment
Not available


The Subscription Plans page displays the available plans, pricing, premium benefits and applicable free trial offers. Users can also access the Terms of Service, Privacy Policy and Restore Purchase functionality.
12.2 Free vs Premium Access
Functionality
Free User
Premium User
Bird Identification
Image: 30; Sound: 10; Questions: 10
Unlimited identifications
Custom Collections
2 collections
Unlimited collections
Collection Storage
50 birds overall
Unlimited storage
Bird Details
Images, Calls & Songs, Basic bird information (Overview + Scientific classification)
Complete bird information
Community Feed
One post per day
Unlimited posts
Bird of the Day
One bird per day
Additional featured birds (total 3 per day)
Ask AI
5 query per day
Unlimited queries
Sound Recording Storage
20 recordings
Unlimited recordings


12.3 Subscription Entry Points
Subscription offers during onboarding.
Go Pro and promotional banners on Home.
Feature-specific paywalls when accessing restricted functionalities or reaching usage limits.
Manage Subscription in Settings.
Feature-specific paywalls highlight the benefits associated with the functionality the user is attempting to access.
12.4 Promotional Offers
Users may be presented with promotional subscription offers - 50% discount offer.
Limited-time offers display a countdown indicating their remaining validity.
12.5 Subscription Purchase
Users can select a preferred subscription plan and proceed with a free trial or purchase, depending on the applicable offer.
Upon successful subscription, premium functionalities are unlocked. If the payment fails, users are informed of the failure and provided with an option to retry.
12.6 Managing Subscription
Premium users can view their active subscription plan, subscription start date, premium benefits and time remaining until renewal, wherever applicable.
Weekly and Yearly subscribers can switch to another subscription plan or downgrade to the free plan.
Upgrades take effect immediately.
Downgrades take effect at the end of the current billing cycle.
Existing user data and settings are retained when switching plans.
Lifetime subscribers are not provided with the Switch Plan option.

Currently we don't support upgrading/ downgrading subscription plan, this will be handled only in ~v2


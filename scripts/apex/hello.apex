// Use .apex files to store anonymous Apex.
// You can execute anonymous Apex in VS Code by selecting the
//     apex text and running the command:
//     SFDX: Execute Anonymous Apex with Currently Selected Text
// You can also execute the entire file by running the command:
//     SFDX: Execute Anonymous Apex with Editor Contents

string tempvar = 'Enter_your_name_here';
System.debug('Hello World!');
System.debug('My name is ' + tempvar);

Set<Id> contactIds = new Set<Id>();
 
for (AggregateResult result : [
    SELECT ContactId__c
    FROM Barrister_Practice__c
    WHERE Area_of_Practice_Id__c IN (
        'a3Y9r000000iLszEAE',
        'a3Y9r000000iLsIEAU'
    )
    GROUP BY ContactId__c
    HAVING COUNT(Id) = 2
]) {
    contactIds.add((Id) result.get('ContactId__c'));
}
 
System.debug('Contact IDs: ' + contactIds);
System.debug('Total Contacts: ' + contactIds.size());
 
List<contact> conList = [SELECT Id , Name FROM Contact WHERE Id IN :contactIds];
System.debug('Query size Contacts: ' + conList.size());
For(Contact con : conList){
    System.debug(con.Name);
}


Integer i = 23;
i = null;
System.debug('The value of i is: ' + i);

Map<String, List<String>> areas = new Map<String, List<String>>();

for (Barrister_Practice__c bp : [
    SELECT Area_of_Practice__c, Sub_Area_of_Practice__c
    FROM Barrister_Practice__c
    WHERE ContactId__c = '00396000001k7XMAAY'
    WITH USER_MODE
]) {

    if (areas.containsKey(bp.Area_of_Practice__c)) {
        List<String> subAreas = areas.get(bp.Area_of_Practice__c);
         subAreas.add(bp.Sub_Area_of_Practice__c);
    } else {

        List<String> subAreas = new List<String>();
        if(bp.Area_of_Practice__c != bp.Sub_Area_of_Practice__c){ subAreas.add(bp.Sub_Area_of_Practice__c); }
        areas.put(bp.Area_of_Practice__c, subAreas);
    }
}

for()

System.debug('Areas: ' + areas);